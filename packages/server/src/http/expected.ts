import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, Expected, NotNeeded } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { writeExpected } from '../downloads/expected.ts'
import { formats, timeIn } from '../downloads/index.ts'
import { markNotNeeded, readExpected } from '../expected.ts'
import { formOf, personOf } from './access.ts'

// Who only sees some of the submissions does not see this: it would say that the others are missing.
const config = { access: 'viewer', readsSubmissions: true } as const
const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
const params = Type.Object({ slug: Type.String() })

/** What has arrived of what was awaited, and what is missing. */
export const expectedRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  done,
) => {
  app.get(
    '/api/manage/forms/:slug/expected',
    { config, schema: { params, response: { 200: Expected, ...refused } } },
    (request) => readExpected(database, formOf(request)),
  )
  app.put(
    '/api/manage/forms/:slug/expected/:question/not-needed',
    {
      config,
      schema: {
        params: Type.Object({ ...params.properties, question: Type.String() }),
        body: NotNeeded,
        response: { 200: Type.Object({ isDone: Type.Literal(true) }), 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { options, reason } = request.body
      const at = {
        formId: formOf(request),
        question: request.params.question,
        personId: personOf(request).id,
      }
      if (!(await markNotNeeded(database, at, options, reason)))
        return reply.code(409).send({ error: 'changed' })
      return reply.send({ isDone: true })
    },
  )
  app.get(
    '/api/manage/forms/:slug/expected.xlsx',
    { config, schema: { params, querystring: Type.Object({ timeZone: Type.Optional(Type.String()) }) } },
    async (request, reply) => {
      const localTime = timeIn(request.query.timeZone)
      if (!localTime) return reply.code(400).send({ error: 'invalid_request' } satisfies ApiError)
      return reply
        .type(formats.xlsx.type)
        .header('content-disposition', `attachment; filename="${request.params.slug}-que-falta.xlsx"`)
        .send(writeExpected(await readExpected(database, formOf(request)), localTime))
    },
  )
  done()
}
