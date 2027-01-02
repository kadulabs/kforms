import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, Results, WrittenAnswers } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { readResults, readWritten } from '../results.ts'
import { formOf, partsOf } from './access.ts'

const refused = { 401: ApiError, 403: ApiError }

/** What all the submissions of a form say together, for who can see them. */
export const resultRoutes: FastifyPluginCallbackTypebox<{ database: Database; timeZone: string }> = (
  app,
  { database, timeZone },
  done,
) => {
  app.get(
    '/api/manage/forms/:slug/results',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: { params: Type.Object({ slug: Type.String() }), response: { 200: Results, ...refused } },
    },
    (request) => readResults(database, formOf(request), { parts: partsOf(request), timeZone }),
  )

  app.get(
    '/api/manage/forms/:slug/results/:question',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), question: Type.String() }),
        querystring: Type.Object({ page: Type.Optional(Type.Integer({ minimum: 1 })) }),
        response: { 200: WrittenAnswers, 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const written = await readWritten(database, {
        formId: formOf(request),
        question: request.params.question,
        page: request.query.page ?? 1,
        parts: partsOf(request),
      })
      return written ?? reply.code(404).send({ error: 'not_found' })
    },
  )
  done()
}
