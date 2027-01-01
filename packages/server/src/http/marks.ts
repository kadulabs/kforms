import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  AcceptedAnswer,
  AcceptedIn,
  ApiError,
  Corrections,
  MarkChange,
  ReleasedScores,
  ScoreRelease,
  SubmissionComment,
} from '@kaduforms/api'
import { Type } from 'typebox'
import { accept } from '../accepting.ts'
import { readCorrections } from '../corrections.ts'
import type { Database } from '../database.ts'
import { commentSubmission, markAnswer } from '../marks.ts'
import { readTable } from '../received.ts'
import { hide, release } from '../release.ts'
import { formOf, partsOf, personOf } from './access.ts'

const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 404: ApiError }

/** To correct what somebody has answered to a questionnaire, that who can see the answers can do, and to publish the scores. */
export const markRoutes: FastifyPluginCallbackTypebox<{ database: Database; sendsEmail: boolean }> = (
  app,
  { database, sendsEmail },
  done,
) => {
  app.get(
    '/api/manage/forms/:slug/corrections',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        querystring: Type.Object({
          question: Type.Optional(
            Type.String({ description: 'Without it, the first one with something to correct' }),
          ),
        }),
        response: { 200: Corrections, ...refused },
      },
    },
    async (request, reply) => {
      const { question } = request.query
      const who = { personId: personOf(request).id, parts: partsOf(request) }
      const found = await readCorrections(database, { formId: formOf(request), question, ...who })
      return found ?? reply.code(404).send({ error: 'not_found' })
    },
  )

  app.put(
    '/api/manage/forms/:slug/corrections/:question/accepted',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), question: Type.String() }),
        body: AcceptedAnswer,
        response: { 200: AcceptedIn, ...refused },
      },
    },
    async (request) => {
      const place = { formId: formOf(request), question: request.params.question }
      const changed = await accept(database, { ...place, ...request.body, personId: personOf(request).id })
      return { changed }
    },
  )

  app.patch(
    '/api/manage/forms/:slug/submissions/:number/marks/:question',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String(), question: Type.String() }),
        body: MarkChange,
        response: { 200: MarkChange, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { number, question } = request.params
      const place = { formId: formOf(request), number, question, personId: personOf(request).id }
      const problem = await markAnswer(database, place, request.body)
      if (problem) return reply.code(problem === 'not_found' ? 404 : 422).send({ error: problem })
      return reply.send(request.body)
    },
  )

  app.patch(
    '/api/manage/forms/:slug/submissions/:number',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        body: SubmissionComment,
        response: { 200: SubmissionComment, ...refused },
      },
    },
    async (request, reply) => {
      const { comment } = request.body
      const isKept = await commentSubmission(database, formOf(request), request.params.number, comment)
      return isKept ? reply.send({ comment }) : reply.code(404).send({ error: 'not_found' })
    },
  )

  app.put(
    '/api/manage/forms/:slug/scores',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        body: ScoreRelease,
        response: { 200: ReleasedScores, ...refused },
      },
    },
    async (request) => {
      const { isReleased, numbers, isTold = false } = request.body
      const formId = formOf(request)
      const asked = new Set(numbers)
      // A score without all its points would be another one tomorrow.
      const { submissions } = await readTable(database, formId)
      const chosen = submissions.filter(
        ({ number, release: now, canChangeRelease }) =>
          asked.has(number) && canChangeRelease && (now === 'released') !== isReleased,
      )
      const found = chosen.map(({ number }) => number)
      if (!isReleased) return { changed: await hide(database, formId, found), told: 0 }
      const toTell = isTold && sendsEmail ? chosen : []
      return release(database, formId, found, {
        toTell: toTell.flatMap(({ number, email }) => (email ? [{ number, email }] : [])),
        by: personOf(request).id,
      })
    },
  )
  done()
}
