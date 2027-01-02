import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, MessagesRead, NewMessage } from '@kaduforms/api'
import { Type } from 'typebox'
import { settleMessages, writeToPerson } from '../conversation.ts'
import type { Database } from '../database.ts'
import { formOf, personOf } from './access.ts'

const refusals = { not_found: 404, changed: 409, unreachable: 422 } as const
const config = { access: 'partial', readsSubmissions: true } as const
const params = Type.Object({ slug: Type.String(), number: Type.String() })
const Done = Type.Object({ isDone: Type.Literal(true) })
const done = { isDone: true } as const
const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 404: ApiError, 409: ApiError, 422: ApiError }

/** What who reviews a request writes to who has sent it. What this one writes is with the rest of what it can do. */
export const conversationRoutes: FastifyPluginCallbackTypebox<{ database: Database; sendsEmail: boolean }> = (
  app,
  { database, sendsEmail },
  isReady,
) => {
  app.post(
    '/api/manage/forms/:slug/submissions/:number/messages',
    { config, schema: { params, body: NewMessage, response: { 201: Done, ...refused } } },
    async (request, reply) => {
      const at = { formId: formOf(request), number: request.params.number, personId: personOf(request).id }
      const problem = await writeToPerson(database, at, request.body, sendsEmail)
      if (problem) return reply.code(refusals[problem]).send({ error: problem })
      return reply.code(201).send(done)
    },
  )
  // Nobody has to answer them: an «all right, thank you» does not need anything else.
  app.put(
    '/api/manage/forms/:slug/submissions/:number/messages/read',
    { config, schema: { params, body: MessagesRead, response: { 200: Done, ...refused } } },
    async (request, reply) => {
      const at = { formId: formOf(request), number: request.params.number }
      const problem = await settleMessages(database, at, request.body.after)
      if (problem) return reply.code(refusals[problem]).send({ error: problem })
      return reply.send(done)
    },
  )
  isReady()
}
