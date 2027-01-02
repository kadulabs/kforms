import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  ChosenResults,
  PublicResults,
  PublicResultsState,
  ResultsToPublish,
  RetiredResults,
} from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import {
  findPublicResults,
  formOfPicture,
  publishResults,
  readPublicResults,
  readyToPublish,
  retireResults,
} from '../public-results.ts'
import { formOf } from './access.ts'
import { outlineOf } from './forms.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }

/** The results of a form that anybody can read, and what is decided about them. */
export const publicResultRoutes: FastifyPluginCallbackTypebox<{ database: Database; timeZone: string }> = (
  app,
  { database, timeZone },
  done,
) => {
  app.get(
    '/api/forms/:slug/results',
    {
      config: { access: 'public' },
      schema: { params, response: { 200: Type.Union([PublicResults, RetiredResults]), 404: ApiError } },
    },
    async ({ params: { slug } }, reply) => {
      const results = await readPublicResults(database, slug)
      if (!results) return reply.code(404).send({ error: 'not_found' })
      const { isRetired, form, told, quiz, takenAt, message, total, firstDay, lastDay } = results
      if (isRetired) return reply.send({ isRetired: true, ...outlineOf(form, 'closed') })
      return reply.send({
        slug: results.slug,
        form,
        total,
        firstDay,
        lastDay,
        takenAt: takenAt.toISOString(),
        ...(message !== null && { message }),
        questions: told,
        ...(quiz && { quiz }),
      })
    },
  )

  const readState = async (formId: string) => {
    const results = await findPublicResults(database, formId)
    if (!results) return {}
    const { isRetired, takenAt, total, arrived, canUpdate, questions, quizParts, message } = results
    return {
      state: {
        isRetired,
        takenAt: takenAt.toISOString(),
        total,
        arrived,
        canUpdate,
        questions,
        ...(quizParts.length > 0 && { quizParts }),
        ...(message !== null && { message }),
      },
    }
  }
  const State = Type.Object({ state: Type.Optional(PublicResultsState) })

  app.get(
    '/api/manage/forms/:slug/public-results',
    { config: { access: 'summary' }, schema: { params, response: { 200: State, ...refused } } },
    // They have more submissions than the ones that who only sees some of them can count.
    (request) => (request.membership?.role === 'partial' ? {} : readState(formOf(request))),
  )

  app.get(
    '/api/manage/forms/:slug/public-results/new',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: { params, response: { 200: ResultsToPublish, 409: ApiError, ...refused } },
    },
    async (request, reply) => {
      const formId = formOf(request)
      const ready = await readyToPublish(database, formId, timeZone)
      if (!ready) return reply.code(409).send({ error: 'few_submissions' })
      const { picture, last, isAsBefore } = ready
      const { total, firstDay, lastDay, takenAt, told, quiz } = picture
      return reply.send({
        form: await formOfPicture(database, formId, picture),
        total,
        firstDay,
        lastDay,
        takenAt: takenAt.toISOString(),
        questions: told,
        ...(quiz && { quiz }),
        ...(last && {
          chosen: last.questions,
          ...(last.quizParts.length > 0 && { quizParts: last.quizParts }),
          ...(last.message !== null && { message: last.message }),
        }),
        isPublished: last !== undefined && !last.isRetired,
        arrived: last && isAsBefore ? last.arrived : 0,
      })
    },
  )

  app.put(
    '/api/manage/forms/:slug/public-results',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: {
        params,
        body: ChosenResults,
        response: { 200: State, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const formId = formOf(request)
      const { questions, quizParts = [], message } = request.body
      const chosen = { questions, quizParts, message: message?.trim() || null, timeZone }
      const problem = await publishResults(database, formId, chosen)
      if (problem) return reply.code(problem === 'few_submissions' ? 409 : 422).send({ error: problem })
      return reply.send(await readState(formId))
    },
  )

  app.patch(
    '/api/manage/forms/:slug/public-results',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: Type.Object({ isRetired: Type.Boolean() }),
        response: { 200: State, 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const formId = formOf(request)
      if (!(await retireResults(database, formId, request.body.isRetired)))
        return reply.code(404).send({ error: 'not_found' })
      return reply.send(await readState(formId))
    },
  )
  done()
}
