import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { AnsweredForm, ApiError, OwnSubmissionList } from '@kforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { findOwn, listOwn } from '../own-submissions.ts'
import { personOf } from './access.ts'

const params = Type.Object({ number: Type.String() })

/** What each person has sent. */
export const ownRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (app, { database }, done) => {
  app.get(
    '/api/submissions',
    { config: { access: 'signed-in' }, schema: { response: { 200: OwnSubmissionList, 401: ApiError } } },
    async (request) => {
      const found = await listOwn(database, personOf(request).id)
      return {
        submissions: found.map((each) => ({ ...each, submittedAt: each.submittedAt.toISOString() })),
      }
    },
  )

  app.get(
    '/api/submissions/:number',
    {
      config: { access: 'signed-in' },
      schema: { params, response: { 200: AnsweredForm, 401: ApiError, 404: ApiError } },
    },
    async (request, reply) => {
      const found = await findOwn(database, personOf(request).id, request.params.number)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      return reply.send({ ...found, submittedAt: found.submittedAt.toISOString() })
    },
  )
  done()
}
