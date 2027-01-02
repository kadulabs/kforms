import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  Draft,
  DraftChange,
  EditingNow,
  FormAddress,
  HelpChange,
  NewForm,
  NewVersion,
  Presence,
  PublishedDraft,
  PublishedHelp,
  PublishedVersion,
  Regraded,
  RegradingPreview,
  SavedDraft,
  ShortAddress,
  VersionHistory,
} from '@kaduforms/api'
import { isSlug, readForm } from '@kaduforms/core'
import { Type } from 'typebox'
import { changePlacements } from '../collections.ts'
import { missingIn } from '../kept.ts'
import type { Database } from '../database.ts'
import { changeAddress, createForm, draftAuthors, readDraft, saveDraft, shortAddress } from '../editing.ts'
import { leaveEditor, otherEditors, stayInEditor } from '../editing-now.ts'
import type { Attachments } from '../files.ts'
import { publishHelp } from '../help.ts'
import { publishDraft, readPublished } from '../publishing.ts'
import { previewRegrading } from '../regrading.ts'
import { readHistory, readVersion } from '../versions.ts'
import { formOf, personOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }

/** Each one comes whole, to say what changed in it. */
const versionsPerPage = 10
const refusals = { changed_elsewhere: 409, no_files: 409, cannot_be_published: 422 } as const

interface Options {
  database: Database
  attachments: Attachments | undefined
  sendsEmail: boolean
}

/** To create a form, to change it and to publish it. */
export const editingRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, attachments, sendsEmail },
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
      const missing = await missingIn(database, read.form)
      if (missing) return reply.code(422).send({ error: missing })
      const { id } = personOf(request)
      const { collection, isDelivered } = request.body
      const slug = await createForm(database, read.form, id, isDelivered)
      if (collection) await changePlacements(database, id, { add: [{ collection, form: slug }] })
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
        authors: await draftAuthors(database, formOf(request), personOf(request).id),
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
      const missing = await missingIn(database, read.form)
      if (missing) return reply.code(422).send({ error: missing })
      const { id } = personOf(request)
      const saved = await saveDraft(database, formOf(request), read.form, request.body.revision, id)
      if (!saved) return reply.code(409).send({ error: 'changed_elsewhere' })
      return reply.send({ revision: saved.revision, savedAt: saved.savedAt.toISOString() })
    },
  )

  // Each browser asks every few seconds: in the log, only if it fails.
  const now = '/api/manage/forms/:slug/editing'
  const quiet = { config: { access: 'editor' }, logLevel: 'warn' } as const
  app.get(now, { ...quiet, schema: { params, response: { 200: EditingNow, ...refused } } }, async (request) =>
    otherEditors(database, formOf(request), personOf(request).id),
  )
  app.put(
    now,
    {
      ...quiet,
      schema: { params, body: Presence, response: { 200: EditingNow, 400: ApiError, ...refused } },
    },
    async (request) => {
      const [formId, { id }] = [formOf(request), personOf(request)]
      await stayInEditor(database, formId, id, request.body)
      return otherEditors(database, formId, id)
    },
  )
  app.delete(
    now,
    { ...quiet, schema: { params, response: { 204: Type.Null(), ...refused } } },
    async (request, reply) => {
      await leaveEditor(database, formOf(request), personOf(request).id)
      return reply.code(204).send(null)
    },
  )

  app.post(
    '/api/manage/forms/:slug/versions',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: NewVersion,
        response: {
          200: PublishedVersion,
          201: PublishedVersion,
          400: ApiError,
          409: ApiError,
          422: ApiError,
          ...refused,
        },
      },
    },
    async (request, reply) => {
      const { revision, seen, regrades, note } = request.body
      // Nobody that has it can know anything of what has been answered.
      if (regrades && request.membership!.hidesSubmissions)
        return reply.code(403).send({ error: 'submissions_hidden' })
      const read = seen && readForm(seen.form)
      if (read && !('form' in read)) return reply.code(422).send({ error: 'invalid_form' })
      const missing = read && (await missingIn(database, read.form))
      if (missing) return reply.code(422).send({ error: missing })
      const result = await publishDraft(database, formOf(request), revision, {
        personId: personOf(request).id,
        acceptsFiles: Boolean(attachments),
        seen: read && { form: read.form, version: seen.version },
        regrades: regrades && { isTold: regrades.isTold && sendsEmail },
        note,
      })
      if ('refused' in result) return reply.code(refusals[result.refused]).send({ error: result.refused })
      const { publishedAt, isNew, ...published } = result
      return reply.code(isNew ? 201 : 200).send({ ...published, publishedAt: publishedAt.toISOString() })
    },
  )

  app.get(
    '/api/manage/forms/:slug/versions',
    {
      config: { access: 'editor' },
      schema: {
        params,
        querystring: Type.Object({ page: Type.Optional(Type.Integer({ minimum: 1, maximum: 1_000_000 })) }),
        response: { 200: VersionHistory, 400: ApiError, ...refused },
      },
    },
    async (request) => {
      const { total, page, versions, before } = await readHistory(database, formOf(request), {
        personId: personOf(request).id,
        page: request.query.page ?? 1,
        pageSize: versionsPerPage,
      })
      return {
        total,
        page,
        pageSize: versionsPerPage,
        versions: versions.map(({ publishedAt, by, note, ...version }) => ({
          ...version,
          publishedAt: publishedAt.toISOString(),
          ...(by && { by }),
          ...(note && { note }),
        })),
        ...(before && { before: { form: before } }),
      }
    },
  )

  app.get(
    '/api/manage/forms/:slug/versions/:version',
    {
      config: { access: 'editor' },
      schema: {
        params: Type.Object({
          ...params.properties,
          version: Type.Integer({ minimum: 1, maximum: 2_147_483_647 }),
        }),
        response: { 200: PublishedDraft, 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const found = await readVersion(database, formOf(request), request.params.version)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      return reply.send({ ...found, publishedAt: found.publishedAt.toISOString() })
    },
  )

  app.post(
    '/api/manage/forms/:slug/help',
    {
      config: { access: 'editor' },
      schema: {
        params,
        body: HelpChange,
        response: { 200: PublishedHelp, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const result = await publishHelp(database, formOf(request), request.body, personOf(request).id)
      if (!('refused' in result)) return result
      reply.code(result.refused === 'invalid_form' ? 422 : 409)
      return { error: result.refused }
    },
  )

  app.post(
    '/api/manage/forms/:slug/regrading',
    {
      config: { access: 'editor', readsSubmissions: true },
      schema: {
        params,
        body: RegradingPreview,
        response: { 200: Regraded, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const read = readForm(request.body.form)
      if (!('form' in read)) return reply.code(422).send({ error: 'invalid_form' })
      const published = await readPublished(database, formOf(request))
      if (!published) return reply.code(409).send({ error: 'not_published' })
      return previewRegrading(database, formOf(request), { before: published.form, after: read.form })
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
      if (!(await changeAddress(database, formOf(request), slug, personOf(request).id)))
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
