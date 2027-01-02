import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, RequestJoin } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { joinRequests } from '../joining.ts'
import { formOf, partsOf, personOf } from './access.ts'

const refusals = { not_found: 404, changed: 409, unknown_request: 422 } as const

/** Two requests that are the same. */
export const joiningRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  isReady,
) => {
  app.post(
    '/api/manage/forms/:slug/submissions/:number/joined',
    {
      config: { access: 'partial', readsSubmissions: true, needsRelease: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        body: RequestJoin,
        response: {
          200: Type.Object({ isDone: Type.Literal(true) }),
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
      const problem = await joinRequests(database, {
        formId: formOf(request),
        number: request.params.number,
        into: request.body.into,
        personId: personOf(request).id,
        parts: partsOf(request),
      })
      if (problem) return reply.code(refusals[problem]).send({ error: problem })
      return reply.send({ isDone: true as const })
    },
  )
  isReady()
}
