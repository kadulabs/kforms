import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, RemovalList } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import {
  countDoubts,
  hasFiles,
  listRemovals,
  removeDoubts,
  removeSubmission,
  removeSubmissions,
} from '../removals.ts'
import { formOf, personOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }
const allOfThem = Type.Object({
  total: Type.Integer({
    minimum: 1,
    description: 'How many there are: if there are others, none is removed',
  }),
})

interface Options {
  database: Database
  /** Nobody can remove what a form has received. */
  keepsSubmissions: boolean
}

/** What is removed for ever, and who has done it. Only the owner of the form does it. */
export const removalRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, keepsSubmissions },
  done,
) => {
  const removalsOf = async (formId: string): Promise<RemovalList> => ({
    removals: (await listRemovals(database, formId)).map(({ removedAt, number, isDoubt, ...removal }) => ({
      ...removal,
      removedAt: removedAt.toISOString(),
      ...(number !== null && { number }),
      ...(isDoubt && { isDoubt }),
    })),
    doubts: await countDoubts(database, formId),
    hasFiles: await hasFiles(database, formId),
  })

  app.get(
    '/api/manage/forms/:slug/removals',
    { config: { access: 'editor' }, schema: { params, response: { 200: RemovalList, ...refused } } },
    (request) => removalsOf(formOf(request)),
  )

  app.delete(
    '/api/manage/forms/:slug/submissions/:number',
    {
      config: { access: 'owner', needsRelease: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        response: { 200: RemovalList, 404: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      if (keepsSubmissions) return reply.code(409).send({ error: 'cannot_be_removed' })
      const [formId, personId] = [formOf(request), personOf(request).id]
      if (!(await removeSubmission(database, formId, { number: request.params.number, personId })))
        return reply.code(404).send({ error: 'not_found' })
      return reply.send(await removalsOf(formId))
    },
  )

  app.delete(
    '/api/manage/forms/:slug/submissions',
    {
      config: { access: 'owner', needsRelease: true },
      schema: {
        params,
        querystring: allOfThem,
        response: { 200: RemovalList, 400: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      if (keepsSubmissions) return reply.code(409).send({ error: 'cannot_be_removed' })
      const [formId, personId] = [formOf(request), personOf(request).id]
      if (!(await removeSubmissions(database, formId, { total: request.query.total, personId })))
        return reply.code(409).send({ error: 'other_total' })
      return reply.send(await removalsOf(formId))
    },
  )

  app.delete(
    '/api/manage/forms/:slug/doubts/:id',
    {
      config: { access: 'owner', needsRelease: true },
      schema: {
        params: Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) }),
        response: { 204: Type.Null(), 400: ApiError, 404: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      if (keepsSubmissions) return reply.code(409).send({ error: 'cannot_be_removed' })
      const one = { id: request.params.id, personId: personOf(request).id }
      const isDone = await removeDoubts(database, formOf(request), one)
      return isDone ? reply.code(204).send(null) : reply.code(404).send({ error: 'not_found' })
    },
  )

  app.delete(
    '/api/manage/forms/:slug/doubts',
    {
      config: { access: 'owner', needsRelease: true },
      schema: {
        params,
        querystring: allOfThem,
        response: { 200: RemovalList, 400: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      if (keepsSubmissions) return reply.code(409).send({ error: 'cannot_be_removed' })
      const all = { total: request.query.total, personId: personOf(request).id }
      if (!(await removeDoubts(database, formOf(request), all)))
        return reply.code(409).send({ error: 'other_total' })
      return reply.send(await removalsOf(formOf(request)))
    },
  )
  done()
}
