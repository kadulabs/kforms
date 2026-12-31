import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  CollectionId,
  CollectionName,
  CopiedCollection,
  NewCollection,
  PlacementChange,
} from '@kaduforms/api'
import type { Database } from '../database.ts'
import {
  changePlacements,
  copyCollection,
  createCollection,
  deleteCollection,
  renameCollection,
} from '../collections.ts'
import { personOf } from './access.ts'

const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
const statuses = { not_found: 404, name_taken: 409 } as const

/** How each person puts together the forms of its list. */
export const collectionRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  done,
) => {
  app.post(
    '/api/manage/collections',
    {
      config: { access: 'signed-in' },
      schema: { body: NewCollection, response: { 201: CollectionId, 409: ApiError, ...refused } },
    },
    async (request, reply) => {
      const id = await createCollection(database, personOf(request).id, request.body)
      return id ? reply.code(201).send({ id }) : reply.code(409).send({ error: 'name_taken' })
    },
  )

  app.patch(
    '/api/manage/collections',
    {
      config: { access: 'signed-in' },
      schema: {
        description: 'It says what has changed, and not what was already like that.',
        body: PlacementChange,
        response: { 200: PlacementChange, ...refused },
      },
    },
    (request) => changePlacements(database, personOf(request).id, request.body),
  )

  app.patch(
    '/api/manage/collections/:id',
    {
      config: { access: 'signed-in' },
      schema: {
        params: CollectionId,
        body: CollectionName,
        response: { 200: CollectionId, 404: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const result = await renameCollection(database, personOf(request).id, id, request.body.name)
      return result === 'done' ? reply.send({ id }) : reply.code(statuses[result]).send({ error: result })
    },
  )

  app.delete(
    '/api/manage/collections/:id',
    {
      config: { access: 'signed-in' },
      schema: { params: CollectionId, response: { 200: CollectionId, 404: ApiError, ...refused } },
    },
    async (request, reply) => {
      const { id } = request.params
      const isDone = await deleteCollection(database, personOf(request).id, id)
      return isDone ? reply.send({ id }) : reply.code(404).send({ error: 'not_found' })
    },
  )

  app.post(
    '/api/manage/collections/:id/copy',
    {
      config: { access: 'creator' },
      schema: {
        params: CollectionId,
        body: CollectionName,
        response: { 201: CopiedCollection, 404: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { params, body } = request
      const result = await copyCollection(database, personOf(request).id, params.id, body.name)
      return typeof result === 'object'
        ? reply.code(201).send(result)
        : reply.code(statuses[result]).send({ error: result })
    },
  )
  done()
}
