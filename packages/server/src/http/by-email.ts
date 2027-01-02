import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, ByEmailChange, ByEmailIfAny, DiscardedEmails } from '@kaduforms/api'
import { Type } from 'typebox'
import { byEmailOf, changeByEmail, listDiscarded, submitDiscarded } from '../by-email.ts'
import type { Database } from '../database.ts'
import { formOf } from './access.ts'

interface Options {
  database: Database
  timeZone: string
  /** The one of the mailbox. Without it, nothing arrives by email. */
  address: string | undefined
}

const params = Type.Object({ slug: Type.String() })
const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 404: ApiError }

/** The requests that arrive by email: whether a form takes them, and what did not look like one. */
export const byEmailRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, timeZone, address },
  done,
) => {
  const read = async (formId: string): Promise<ByEmailIfAny> => {
    const byEmail = address && (await byEmailOf(database, formId, address))
    return byEmail ? { byEmail } : {}
  }
  app.get(
    '/api/manage/forms/:slug/by-email',
    { config: { access: 'editor' }, schema: { params, response: { 200: ByEmailIfAny, ...refused } } },
    (request) => read(formOf(request)),
  )
  app.put(
    '/api/manage/forms/:slug/by-email',
    {
      config: { access: 'editor' },
      schema: { params, body: ByEmailChange, response: { 200: ByEmailIfAny, ...refused } },
    },
    async (request) => {
      await changeByEmail(database, formOf(request), request.body)
      return read(formOf(request))
    },
  )

  app.get(
    '/api/manage/forms/:slug/discarded-emails',
    {
      config: { access: 'viewer', readsSubmissions: true },
      schema: { params, response: { 200: DiscardedEmails, ...refused } },
    },
    (request) => listDiscarded(database, formOf(request)),
  )
  app.post(
    '/api/manage/forms/:slug/discarded-emails/:id/submission',
    {
      config: { access: 'viewer', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) }),
        response: { 201: Type.Object({ number: Type.String() }), ...refused },
      },
    },
    async (request, reply) => {
      const number = await submitDiscarded(database, formOf(request), request.params.id, timeZone)
      if (!number) return reply.code(404).send({ error: 'not_found' })
      return reply.code(201).send({ number })
    },
  )
  done()
}
