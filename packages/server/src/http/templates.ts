import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, SharedTemplate, TemplateLink } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { cancelTemplateLink, createTemplateLink, findTemplate } from '../templates.ts'
import { formOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }

/** To let others copy a form, and to see what they are going to copy. The copy is created as any other form. */
export const templateRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  done,
) => {
  app.put(
    '/api/manage/forms/:slug/template',
    {
      config: { access: 'editor' },
      schema: { params, response: { 200: TemplateLink, 409: ApiError, ...refused } },
    },
    async (request, reply) => {
      const code = await createTemplateLink(database, formOf(request))
      return code ? reply.send({ code }) : reply.code(409).send({ error: 'not_published' })
    },
  )

  app.delete(
    '/api/manage/forms/:slug/template',
    { config: { access: 'editor' }, schema: { params, response: { 200: TemplateLink, ...refused } } },
    async (request) => {
      await cancelTemplateLink(database, formOf(request))
      return {}
    },
  )

  app.get(
    '/api/templates/:code',
    {
      config: { access: 'signed-in' },
      schema: {
        params: Type.Object({ code: Type.String() }),
        response: { 200: SharedTemplate, 401: ApiError, 404: ApiError },
      },
    },
    async (request, reply) => {
      const found = await findTemplate(database, request.params.code)
      return found ? reply.send(found) : reply.code(404).send({ error: 'not_found' })
    },
  )
  done()
}
