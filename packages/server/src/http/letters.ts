import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, WrittenLetter } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { findLetter, findOwnLetter } from '../letters.ts'
import { formOf, partsOf } from './access.ts'
import { waysToChange } from './own.ts'

const response = { 200: WrittenLetter, 401: ApiError, 403: ApiError, 404: ApiError }

/** What a form writes with each submission, for who has sent it and for who sees what arrives. */
export const letterRoutes: FastifyPluginCallbackTypebox<{ database: Database; timeZone: string }> = (
  app,
  { database, timeZone },
  done,
) => {
  for (const { path, access, params, whichOf } of waysToChange)
    app.get(
      `${path}/letters/:id`,
      {
        config: { access },
        schema: { params: Type.Object({ ...params.properties, id: Type.String() }), response },
      },
      async (request, reply) => {
        const { id } = request.params as { id: string }
        const letter = await findOwnLetter(database, whichOf(request), id, timeZone)
        return letter ? reply.send(letter) : reply.code(404).send({ error: 'not_found' })
      },
    )

  app.get(
    '/api/manage/forms/:slug/submissions/:number/letters/:id',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String(), id: Type.String() }),
        response,
      },
    },
    async (request, reply) => {
      const { number, id } = request.params
      const where = { formId: formOf(request), number, parts: partsOf(request) }
      const letter = await findLetter(database, where, id, timeZone)
      return letter ? reply.send(letter) : reply.code(404).send({ error: 'not_found' })
    },
  )
  done()
}
