import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  DeliveredOne,
  DeliveredSheet,
  DeliverySheet,
  mostSheetRows,
  OneToDeliver,
  SheetToDeliver,
} from '@kaduforms/api'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { deliver, deliverOne, readDeliverySheet } from '../deliveries.ts'
import { formOf, personOf } from './access.ts'

/** In bytes, with a thousand for each row. */
const largestSheet = mostSheetRows * 1000

interface Options {
  database: Database
  timeZone: string
  mostEmails: number | undefined
}

const refusals = {
  not_found: 404,
  not_delivered: 409,
  changed: 409,
  already: 409,
  has_reader: 409,
  invalid_email: 422,
  invalid_answers: 422,
  too_many: 422,
} as const

const whoIn = (request: FastifyRequest) => ({ formId: formOf(request), personId: personOf(request).id })

/** What who manages a form that nobody answers writes for each person. */
export const deliveryRoutes: FastifyPluginCallbackTypebox<Options> = (app, { database, ...where }, done) => {
  const params = Type.Object({ slug: Type.String() })
  const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
  app.get(
    '/api/manage/forms/:slug/deliveries',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: { params, response: { 200: DeliverySheet, ...refused } },
    },
    async (request) => readDeliverySheet(database, whoIn(request), where.mostEmails),
  )
  app.put(
    '/api/manage/forms/:slug/deliveries',
    {
      config: { access: 'editor', readsSubmissions: true },
      bodyLimit: largestSheet,
      schema: { params, body: SheetToDeliver, response: { 200: DeliveredSheet, 409: ApiError, ...refused } },
    },
    async (request, reply) => {
      const delivered = await deliver(database, whoIn(request), request.body, where)
      if ('refused' in delivered) return reply.code(409).send({ error: delivered.refused })
      return reply.send(delivered)
    },
  )
  const refusedOne = { ...refused, 404: ApiError, 409: ApiError, 422: ApiError }
  app.post(
    '/api/manage/forms/:slug/deliveries',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: { params, body: OneToDeliver, response: { 201: DeliveredOne, ...refusedOne } },
    },
    async (request, reply) => {
      const delivered = await deliverOne(database, whoIn(request), request.body, where)
      if ('refused' in delivered)
        return reply.code(refusals[delivered.refused]).send({ error: delivered.refused })
      return reply.code(201).send(delivered)
    },
  )
  app.put(
    '/api/manage/forms/:slug/deliveries/:number',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        body: OneToDeliver,
        response: { 200: DeliveredOne, ...refusedOne },
      },
    },
    async (request, reply) => {
      const which = { ...whoIn(request), number: request.params.number }
      const delivered = await deliverOne(database, which, request.body, where)
      if ('refused' in delivered)
        return reply.code(refusals[delivered.refused]).send({ error: delivered.refused })
      return reply.send(delivered)
    },
  )
  done()
}
