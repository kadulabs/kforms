import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, Trash, TrashedForm } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { deleteTrashed, listTrash, restoreForm, type TrashedForm as Trashed, trashForm } from '../trash.ts'
import { formOf, personOf } from './access.ts'

const refused = { 401: ApiError, 403: ApiError }
const params = Type.Object({ id: Type.String({ format: 'uuid' }) })

const toForm = ({ trashedAt, until, ...form }: Trashed): TrashedForm => ({
  ...form,
  trashedAt: trashedAt.toISOString(),
  until: until.toISOString(),
})

interface Options {
  database: Database
  /** Nobody can remove what a form has received. */
  keepsSubmissions: boolean
}

/** What the owner of a form removes, and can recover. */
export const trashRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, keepsSubmissions },
  done,
) => {
  const trashOf = async (personId: string): Promise<Trash> => ({
    forms: (await listTrash(database, personId)).map(toForm),
  })

  app.delete(
    '/api/manage/forms/:slug',
    {
      config: { access: 'owner', needsRelease: true },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        response: { 200: TrashedForm, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const personId = personOf(request).id
      const form = await trashForm(database, formOf(request), { personId, keepsSubmissions })
      return form ? reply.send(toForm(form)) : reply.code(409).send({ error: 'cannot_be_removed' })
    },
  )

  app.get(
    '/api/manage/trash',
    { config: { access: 'signed-in' }, schema: { response: { 200: Trash, 401: ApiError } } },
    (request) => trashOf(personOf(request).id),
  )

  app.post(
    '/api/manage/trash/:id/restore',
    {
      config: { access: 'signed-in' },
      schema: {
        params,
        querystring: Type.Object({
          undo: Type.Optional(Type.Boolean({ description: 'As open as it was, and not closed' })),
        }),
        response: { 200: Type.Object({ slug: Type.String() }), 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { undo: isUndone = false } = request.query
      const slug = await restoreForm(database, request.params.id, {
        personId: personOf(request).id,
        isUndone,
      })
      return slug ? reply.send({ slug }) : reply.code(404).send({ error: 'not_found' })
    },
  )

  app.delete(
    '/api/manage/trash/:id',
    {
      config: { access: 'signed-in' },
      schema: { params, response: { 200: Trash, 400: ApiError, 404: ApiError, ...refused } },
    },
    async (request, reply) => {
      const personId = personOf(request).id
      if (!(await deleteTrashed(database, request.params.id, { personId, keepsSubmissions })))
        return reply.code(404).send({ error: 'not_found' })
      return reply.send(await trashOf(personId))
    },
  )
  done()
}
