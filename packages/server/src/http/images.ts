import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, KeptImage } from '@kforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { hasForms } from '../forms.ts'
import { findImage, keepImage, largestImage, readImage } from '../images.ts'
import { type Limit, networkOf } from '../limits.ts'
import { personOf } from './access.ts'

interface Options {
  database: Database
  /** In megabytes, for all that comes from the same network. */
  limit: Limit
}

/** The images of the forms: who writes one sends them, and anybody can see them. */
export const imageRoutes: FastifyPluginCallbackTypebox<Options> = (app, { database, limit }, done) => {
  app.removeAllContentTypeParsers()
  app.addContentTypeParser('application/octet-stream', { parseAs: 'buffer' }, (_request, content, parsed) =>
    parsed(null, content),
  )

  // It is not of a form: the one that comes in a file arrives before the form is created.
  app.post(
    '/api/manage/images',
    {
      config: { access: 'signed-in' },
      bodyLimit: largestImage,
      schema: {
        response: {
          201: KeptImage,
          400: ApiError,
          401: ApiError,
          403: ApiError,
          413: ApiError,
          422: ApiError,
          429: ApiError,
        },
      },
    },
    async (request, reply) => {
      const { id, mayCreateForms } = personOf(request)
      if (!mayCreateForms && !(await hasForms(database, id, { onlyOwn: true })))
        return reply.code(403).send({ error: 'may_not_create' })
      const content = request.body
      const file = Buffer.isBuffer(content) ? readImage(content) : undefined
      if (!Buffer.isBuffer(content) || !file) return reply.code(422).send({ error: 'other_format' })
      const wait = limit(networkOf(request.ip), Math.ceil(content.length / 1_000_000))
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      const { width, height } = file
      return reply.code(201).send({ sha256: await keepImage(database, file, content), width, height })
    },
  )

  app.get(
    '/api/images/:sha256',
    { config: { access: 'public' }, schema: { params: Type.Object({ sha256: Type.String() }) } },
    async (request, reply) => {
      const image = await findImage(database, request.params.sha256)
      if (!image) return reply.code(404).send({ error: 'not_found' } satisfies ApiError)
      return (
        reply
          .header('cache-control', 'public, max-age=31536000, immutable')
          .header('content-security-policy', "default-src 'none'; sandbox")
          // The programs of email that are pages show it in theirs.
          .header('cross-origin-resource-policy', 'cross-origin')
          .type(image.type)
          .send(image.content)
      )
    },
  )
  done()
}
