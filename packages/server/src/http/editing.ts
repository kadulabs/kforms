import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  Draft,
  DraftChange,
  FormAddress,
  NewForm,
  NewVersion,
  SavedDraft,
  ShortAddress,
  Version,
} from '@kforms/api'
import { isSlug, readForm } from '@kforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { changeAddress, createForm, readDraft, saveDraft, shortAddress } from '../editing.ts'
import type { Attachments } from '../files.ts'
import { hasImages } from '../images.ts'
import { publishDraft, readPublished } from '../publishing.ts'
import { formOf, personOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }

const refusals = { changed_elsewhere: 409, no_files: 409, cannot_be_published: 422 } as const

interface Options {
  database: Database
  attachments: Attachments | undefined
}

/** To create a form, to change it and to publish it. */
export const editingRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, attachments },
  done,
) => {
  app.post(
    '/api/manage/forms',
    {
      config: { access: 'creator' },
      schema: { body: NewForm, response: { 201: FormAddress, 400: ApiError, 422: ApiError, ...refused } },
    },
    async (request, reply) => {
      const read = readForm(request.body.form)
      if (!('form' in read)) return reply.code(422).send({ error: 'invalid_form' })
      if (!(await hasImages(database, read.form))) return reply.code(422).send({ error: 'missing_image' })
      const slug = await createForm(database, read.form, personOf(request).id)
      return reply.code(201).send({ slug })
    },
  )

  app.get(
    '/api/manage/forms/:slug/draft',
    { config: { access: 'editor' }, schema: { params, response: { 200: Draft, ...refused } } },
    async (request) => {
      const { savedAt, ...draft } = await readDraft(database, formOf(request))
      const published = await readPublished(database, formOf(request))
      return {
        ...draft,
        savedAt: savedAt.toISOString(),
        ...(published && { published: { ...published, publishedAt: published.publishedAt.toISOString() } }),
      }
    },
  )

  app.put(
    '/api/manage/forms/:slug/draft',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: DraftChange,
        response: { 200: SavedDraft, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const read = readForm(request.body.form)
      if (!('form' in read)) return reply.code(422).send({ error: 'invalid_form' })
      if (!(await hasImages(database, read.form))) return reply.code(422).send({ error: 'missing_image' })
      const saved = await saveDraft(database, formOf(request), read.form, request.body.revision)
      if (!saved) return reply.code(409).send({ error: 'changed_elsewhere' })
      return reply.send({ revision: saved.revision, savedAt: saved.savedAt.toISOString() })
    },
  )

  app.post(
    '/api/manage/forms/:slug/versions',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: NewVersion,
        response: { 200: Version, 201: Version, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const result = await publishDraft(
        database,
        formOf(request),
        request.body.revision,
        personOf(request).id,
        Boolean(attachments),
      )
      if ('refused' in result) return reply.code(refusals[result.refused]).send({ error: result.refused })
      const { version, publishedAt, isNew } = result
      return reply.code(isNew ? 201 : 200).send({ version, publishedAt: publishedAt.toISOString() })
    },
  )

  app.put(
    '/api/manage/forms/:slug/address',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: FormAddress,
        response: { 200: FormAddress, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { slug } = request.body
      if (!isSlug(slug)) return reply.code(422).send({ error: 'not_an_address' })
      if (!(await changeAddress(database, formOf(request), slug)))
        return reply.code(409).send({ error: 'address_taken' })
      return reply.send({ slug })
    },
  )

  app.put(
    '/api/manage/forms/:slug/short',
    {
      config: { access: 'editor' },
      schema: { params, response: { 200: ShortAddress, 409: ApiError, ...refused } },
    },
    async (request, reply) => {
      const short = await shortAddress(database, formOf(request))
      return short ? reply.send({ short }) : reply.code(409).send({ error: 'not_published' })
    },
  )
  done()
}
