import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, ManagedFormList } from '@kforms/api'
import type { Database } from '../database.ts'
import { listFormsOf } from '../forms.ts'
import { personOf } from './access.ts'

/** What somebody can do with its forms. */
export const manageRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  done,
) => {
  app.get(
    '/api/manage/forms',
    { config: { access: 'signed-in' }, schema: { response: { 200: ManagedFormList, 401: ApiError } } },
    async (request) => {
      const forms = await listFormsOf(database, personOf(request).id)
      return {
        forms: forms.map(({ lastSubmissionAt, ...form }) => ({
          ...form,
          ...(lastSubmissionAt && { lastSubmissionAt: lastSubmissionAt.toISOString() }),
        })),
      }
    },
  )
  done()
}
