import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, DeliveredSheet, DeliverySheet, mostSheetRows, SheetToDeliver } from '@kaduforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { deliver, readDeliverySheet } from '../deliveries.ts'
import { formOf, personOf } from './access.ts'

/** In bytes, with a thousand for each row. */
const largestSheet = mostSheetRows * 1000

interface Options {
  database: Database
  timeZone: string
  mostEmails: number | undefined
}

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
    async (request) => readDeliverySheet(database, formOf(request)),
  )
  app.put(
    '/api/manage/forms/:slug/deliveries',
    {
      config: { access: 'editor', readsSubmissions: true },
      bodyLimit: largestSheet,
      schema: { params, body: SheetToDeliver, response: { 200: DeliveredSheet, 409: ApiError, ...refused } },
    },
    async (request, reply) => {
      const who = { formId: formOf(request), personId: personOf(request).id }
      const delivered = await deliver(database, who, request.body, where)
      if ('refused' in delivered) return reply.code(409).send({ error: delivered.refused })
      return reply.send(delivered)
    },
  )
  done()
}
