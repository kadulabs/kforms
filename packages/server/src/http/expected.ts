import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, Expected, InCharge, NotNeeded } from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { writeExpected } from '../downloads/expected.ts'
import { formats, timeIn } from '../downloads/index.ts'
import { markNotNeeded, putInCharge, readExpected } from '../expected.ts'
import { findForm } from '../forms.ts'
import { formOf, personOf } from './access.ts'

// Who only sees some of the submissions does not see this: it would say that the others are missing.
const config = { access: 'viewer', readsSubmissions: true } as const
const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
const params = Type.Object({ slug: Type.String() })
const ofQuestion = Type.Object({ ...params.properties, question: Type.String() })
const done200 = Type.Object({ isDone: Type.Literal(true) })

const sayingOf = (request: FastifyRequest, question: string) => ({
  formId: formOf(request),
  question,
  personId: personOf(request).id,
})

/** What has arrived of what was awaited, and what is missing. */
export const expectedRoutes: FastifyPluginCallbackTypebox<{ database: Database; sendsEmail: boolean }> = (
  app,
  { database, sendsEmail },
  done,
) => {
  app.get(
    '/api/manage/forms/:slug/expected',
    { config, schema: { params, response: { 200: Expected, ...refused } } },
    async (request) => {
      const [{ questions }, form] = await Promise.all([
        readExpected(database, formOf(request)),
        findForm(database, request.params.slug),
      ])
      return { questions, canRemind: sendsEmail && form?.state === 'open' }
    },
  )
  app.put(
    '/api/manage/forms/:slug/expected/:question/not-needed',
    {
      config,
      schema: {
        params: ofQuestion,
        body: NotNeeded,
        response: { 200: done200, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { options, reason } = request.body
      if (!(await markNotNeeded(database, sayingOf(request, request.params.question), options, reason)))
        return reply.code(409).send({ error: 'changed' })
      return reply.send({ isDone: true })
    },
  )
  app.put(
    '/api/manage/forms/:slug/expected/:question/in-charge',
    {
      config,
      schema: {
        params: ofQuestion,
        body: InCharge,
        response: { 200: done200, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const read = request.body.options.map(({ option, emails }) => ({
        option,
        emails: emails.map(readEmail),
      }))
      if (read.some(({ emails }) => emails.includes(undefined)))
        return reply.code(422).send({ error: 'not_an_email' })
      const inCharge = read as InCharge['options']
      if (!(await putInCharge(database, sayingOf(request, request.params.question), inCharge)))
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
