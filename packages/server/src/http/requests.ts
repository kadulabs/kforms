import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { Amended, AmendedAnswers, ApiError, Inbox, InboxQuery, StateMove } from '@kaduforms/api'
import { Type } from 'typebox'
import { amend } from '../amendments.ts'
import type { Database } from '../database.ts'
import { readInbox } from '../inbox.ts'
import { seesSubmission } from '../parts.ts'
import { moveSubmission } from '../requests.ts'
import { formOf, partsOf, personOf } from './access.ts'

const refusals = {
  not_found: 404,
  changed: 409,
  invalid_state: 422,
  no_reason: 422,
  missing_answers: 422,
  invalid_until: 422,
  unknown_question: 422,
  unreachable: 422,
  invalid_answers: 422,
  nothing_changed: 422,
} as const

interface Options {
  database: Database
  sendsEmail: boolean
  timeZone: string
}

/** To review what has arrived to a request, that who can see the submissions can do. */
export const requestRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, sendsEmail, timeZone },
  done,
) => {
  app.get(
    '/api/manage/requests',
    {
      config: { access: 'signed-in' },
      schema: { querystring: InboxQuery, response: { 200: Inbox, 400: ApiError, 401: ApiError } },
    },
    (request) => readInbox(database, personOf(request).id, request.query),
  )
  app.put(
    '/api/manage/forms/:slug/submissions/:number/state',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        body: StateMove,
        response: {
          200: Type.Pick(StateMove, ['state']),
          400: ApiError,
          401: ApiError,
          403: ApiError,
          404: ApiError,
          409: ApiError,
          422: ApiError,
        },
      },
    },
    async (request, reply) => {
      const place = {
        formId: formOf(request),
        number: request.params.number,
        personId: personOf(request).id,
      }
      const { isEmailed = false, ...move } = request.body
      const problem = await moveSubmission(
        database,
        place,
        { ...move, isEmailed: isEmailed && sendsEmail },
        timeZone,
      )
      if (problem) return reply.code(refusals[problem]).send({ error: problem })
      return reply.send({ state: request.body.state })
    },
  )
  app.put(
    '/api/manage/forms/:slug/submissions/:number/answers',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        body: AmendedAnswers,
        response: {
          200: Amended,
          400: ApiError,
          401: ApiError,
          403: ApiError,
          404: ApiError,
          409: ApiError,
          422: ApiError,
        },
      },
    },
    async (request, reply) => {
      const { number } = request.params
      const formId = formOf(request)
      const { isEmailed = false, ...amending } = request.body
      const problem = await amend(
        database,
        { formId, number, personId: personOf(request).id },
        { ...amending, isEmailed: isEmailed && sendsEmail },
        timeZone,
      )
      if (problem) return reply.code(refusals[problem]).send({ error: problem })
      const parts = partsOf(request)
      // What has been corrected can be what said whose it was.
      return reply.send({ isSeen: !parts || (await seesSubmission(database, formId, number, parts)) })
    },
  )
  done()
}
