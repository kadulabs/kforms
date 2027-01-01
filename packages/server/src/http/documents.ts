import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, KeptDocument } from '@kaduforms/api'
import { documentProblem, largestDocument } from '@kaduforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { findDocument, keepDocument } from '../documents.ts'
import { type Attachments, nameOf } from '../files.ts'
import { hasForms } from '../forms.ts'
import { type Limit, networkOf } from '../limits.ts'
import { personOf } from './access.ts'
import { asAttachment } from './attachment.ts'

interface Options {
  database: Database
  /** Without them, there is no antivirus, and nobody can send a file. */
  attachments: Attachments | undefined
  /** In megabytes, for all that comes from the same network. */
  limit: Limit
}

/** The documents that a form gives: who writes it sends them, and anybody can have them. */
export const documentRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, attachments, limit },
  done,
) => {
  app.removeAllContentTypeParsers()
  app.addContentTypeParser('application/octet-stream', { parseAs: 'buffer' }, (_request, content, parsed) =>
    parsed(null, content),
  )

  // It is not of a form, like the images: the one that comes in a file arrives before the form is created.
  app.post(
    '/api/manage/documents',
    {
      config: { access: 'signed-in' },
      bodyLimit: largestDocument * 1_000_000,
      schema: {
        querystring: Type.Object({ name: Type.String({ minLength: 1, maxLength: 1000 }) }),
        response: {
          201: KeptDocument,
          400: ApiError,
          401: ApiError,
          403: ApiError,
          409: ApiError,
          413: ApiError,
          422: ApiError,
          429: ApiError,
          503: ApiError,
        },
      },
    },
    async (request, reply) => {
      const { id, mayCreateForms } = personOf(request)
      if (!mayCreateForms && !(await hasForms(database, id, 'editor')))
        return reply.code(403).send({ error: 'may_not_create' })
      if (!attachments) return reply.code(409).send({ error: 'no_files' })
      const content = Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0)
      const file = { name: nameOf(request.query.name), size: content.length }
      const problem = documentProblem(file)
      if (problem)
        return reply.code(422).send({ error: problem.code === 'empty-file' ? 'empty_file' : 'other_kind' })
      const wait = limit(networkOf(request.ip), Math.ceil(content.length / 1_000_000))
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      const kept = await keepDocument(database, content, attachments.scan)
      if ('sha256' in kept) return reply.code(201).send({ ...file, sha256: kept.sha256 })
      if (kept.refused === 'infected') {
        request.log.warn({ virus: kept.virus }, 'A document has a virus')
        return reply.code(422).send({ error: kept.refused })
      }
      request.log.error(kept.error, 'A document could not be scanned')
      return reply.code(503).send({ error: kept.refused })
    },
  )

  // With its name, that is the one that it has when it is downloaded.
  app.get(
    '/api/documents/:sha256/:name',
    {
      config: { access: 'public' },
      schema: { params: Type.Object({ sha256: Type.String(), name: Type.String({ maxLength: 1000 }) }) },
    },
    async (request, reply) => {
      const name = nameOf(request.params.name)
      const content = await findDocument(database, request.params.sha256)
      // In an address anybody can write the name that they want.
      if (!content || documentProblem({ name, size: content.length }))
        return reply.code(404).send({ error: 'not_found' } satisfies ApiError)
      return asAttachment(reply, name)
        .header('cache-control', 'public, max-age=31536000, immutable')
        .send(content)
    },
  )
  done()
}
