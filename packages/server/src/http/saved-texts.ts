import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, canEdit, NewSavedText, SavedTexts } from '@kaduforms/api'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { listSavedTexts, removeSavedText, saveText } from '../saved-texts.ts'
import { formOf, personOf } from './access.ts'

const config = { access: 'partial' } as const
const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 404: ApiError, 409: ApiError }
const place = { slug: Type.String() }
const whoIs = (request: FastifyRequest) => ({
  personId: personOf(request).id,
  canEdit: canEdit(request.membership!.role),
})

/** What who reviews a form keeps to write it again. Each answer has all of them, as they are now. */
export const savedTextRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  isReady,
) => {
  const read = async (request: FastifyRequest): Promise<SavedTexts> => ({
    texts: await listSavedTexts(database, formOf(request), whoIs(request)),
  })
  app.get(
    '/api/manage/forms/:slug/texts',
    { config, schema: { params: Type.Object(place), response: { 200: SavedTexts, ...refused } } },
    (request) => read(request),
  )
  app.put(
    '/api/manage/forms/:slug/texts',
    {
      config,
      schema: { params: Type.Object(place), body: NewSavedText, response: { 200: SavedTexts, ...refused } },
    },
    async (request, reply) => {
      const problem = await saveText(database, formOf(request), request.body, whoIs(request))
      if (problem) return reply.code(409).send({ error: problem })
      return reply.send(await read(request))
    },
  )
  app.delete(
    '/api/manage/forms/:slug/texts/:id',
    {
      config,
      schema: {
        params: Type.Object({ ...place, id: Type.String({ format: 'uuid' }) }),
        response: { 200: SavedTexts, ...refused },
      },
    },
    async (request, reply) => {
      if (!(await removeSavedText(database, formOf(request), request.params.id, whoIs(request))))
        return reply.code(404).send({ error: 'not_found' })
      return reply.send(await read(request))
    },
  )
  isReady()
}
