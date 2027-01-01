import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, NewNote } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { addNote, removeNote } from '../notes.ts'
import { formOf, personOf } from './access.ts'

const config = { access: 'partial', readsSubmissions: true } as const
const refused = { 400: ApiError, 401: ApiError, 403: ApiError, 404: ApiError }
const place = { slug: Type.String(), number: Type.String() }
const Done = Type.Object({ isDone: Type.Literal(true) })
const done = { isDone: true } as const

/** What is written down of a submission, that only who can see the submissions reads. */
export const noteRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  isReady,
) => {
  app.post(
    '/api/manage/forms/:slug/submissions/:number/notes',
    { config, schema: { params: Type.Object(place), body: NewNote, response: { 201: Done, ...refused } } },
    async (request, reply) => {
      const at = { formId: formOf(request), number: request.params.number, personId: personOf(request).id }
      if (!(await addNote(database, at, request.body.text)))
        return reply.code(404).send({ error: 'not_found' })
      return reply.code(201).send(done)
    },
  )
  app.delete(
    '/api/manage/forms/:slug/submissions/:number/notes/:id',
    {
      config,
      schema: {
        params: Type.Object({ ...place, id: Type.String({ format: 'uuid' }) }),
        response: { 200: Done, ...refused },
      },
    },
    async (request, reply) => {
      const at = { formId: formOf(request), number: request.params.number, personId: personOf(request).id }
      const isOwner = request.membership?.role === 'owner'
      if (!(await removeNote(database, at, request.params.id, { isOwner })))
        return reply.code(404).send({ error: 'not_found' })
      return reply.send(done)
    },
  )
  isReady()
}
