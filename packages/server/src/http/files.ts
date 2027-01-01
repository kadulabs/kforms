import { Readable } from 'node:stream'
import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, ArrivedFile, AttemptId, NewFile } from '@kaduforms/api'
import { fileProblem, type Form, largestFileOf, questionsOf, type SentFile } from '@kaduforms/core'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import { findRunning } from '../attempts.ts'
import { openToChange } from '../changes.ts'
import type { Database } from '../database.ts'
import { type Attachments, contentOf, findFile, forgetFile, nameOf, receiveFile } from '../files.ts'
import { findForm } from '../forms.ts'
import { type Limit, networkOf } from '../limits.ts'
import { whyNot } from '../submissions.ts'
import { formOf, personOf } from './access.ts'
import { refusals } from './forms.ts'
import { changeRefusals, waysToChange } from './own.ts'

interface Options {
  database: Database
  /** Without them, no file can be attached. */
  attachments: Attachments | undefined
  /** In megabytes, for all that comes from the same network: what is dangerous is that somebody fills the disk. */
  limit: Limit
}

const megabyte = 1_000_000
const version = Type.Integer({ minimum: 1, maximum: 2_147_483_647 })
const File = Type.Object({ number: Type.String(), id: Type.String({ format: 'uuid' }) })
const problems: Record<string, string> = { 'too-heavy': 'too_heavy', 'empty-file': 'empty_file' }

const response = {
  201: ArrivedFile,
  400: ApiError,
  401: ApiError,
  403: ApiError,
  404: ApiError,
  409: ApiError,
  410: ApiError,
  415: ApiError,
  422: ApiError,
  429: ApiError,
  503: ApiError,
}

/** What people attach: to receive it before the answers, and to give it later to who can see them. */
export const fileRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, attachments, limit },
  done,
) => {
  app.removeAllContentTypeParsers()
  // While it arrives: nobody has a whole file in memory.
  app.addContentTypeParser('application/octet-stream', (_request, content, parsed) => parsed(null, content))

  /** For a form that who asks can answer. */
  const receive = async (
    request: FastifyRequest,
    reply: FastifyReply,
    asked: { formId: string; form: Form },
  ) => {
    const refuse = (status: number, error: string) => reply.code(status).send({ error } satisfies ApiError)
    const { query, body, headers } = request
    const { question: id, name: givenName } = query as NewFile
    const question = questionsOf(asked.form.pages).find((each) => each.id === id)
    if (question?.type !== 'file') return refuse(404, 'not_found')
    if (!attachments) return refuse(409, 'no_files')

    const name = nameOf(givenName)
    const largest = largestFileOf(question, attachments.limit) * megabyte
    const size = Number(headers['content-length'] ?? largest)
    const problem = fileProblem(question, { name, size }, attachments.limit)
    if (problem) return refuse(422, problems[problem.code] ?? 'other_kind')
    if (!(body instanceof Readable)) return refuse(422, 'empty_file')
    const wait = limit(networkOf(request.ip), Math.ceil(size / megabyte))
    if (wait !== undefined) {
      reply.header('retry-after', wait)
      return refuse(429, 'too_many_requests')
    }

    // The answer goes in the same connection, that would be closed with the rest of the file still in it.
    const content = body.iterator({ destroyOnReturn: false })
    const { formId } = asked
    const file = await receiveFile(database, content, {
      formId,
      name,
      largest,
      scan: attachments.scan,
    }).catch((error: unknown) => {
      if (body.readableAborted) return undefined
      throw error
    })
    body.resume()
    // Who was sending it has left.
    if (!file) return refuse(400, 'invalid_request')
    if (!('refused' in file)) return reply.code(201).send({ ...file, until: file.until.toISOString() })
    if (file.refused === 'infected') request.log.warn({ virus: file.virus }, 'A file has a virus')
    if (file.refused !== 'not_scanned') return refuse(422, file.refused)
    request.log.error(file.error, 'A file could not be scanned')
    return refuse(503, file.refused)
  }

  app.post(
    '/api/forms/:slug/files',
    {
      config: { access: 'respondent' },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        querystring: Type.Interface([NewFile], { version }),
        response,
      },
    },
    async (request, reply) => {
      const form = await findForm(database, request.params.slug, request.query.version)
      if (!form) return reply.code(404).send({ error: 'not_found' })
      const reason =
        (await whyNot(database, form, request.signedIn?.id)) ??
        (form.timeLimit === null ? undefined : 'not_started')
      return reason ? reply.code(refusals[reason]).send({ error: reason }) : receive(request, reply, form)
    },
  )

  app.post(
    '/api/attempts/:id/files',
    { config: { access: 'respondent' }, schema: { params: AttemptId, querystring: NewFile, response } },
    async (request, reply) => {
      const form = await findRunning(database, request.params.id, request.signedIn?.id)
      return form ? receive(request, reply, form) : reply.code(410).send({ error: 'time_over' })
    },
  )

  for (const { path, access, params, whichOf } of waysToChange)
    app.post(
      `${path}/files`,
      {
        config: { access },
        schema: { params, querystring: Type.Interface([NewFile], { version }), response },
      },
      async (request, reply) => {
        const found = await openToChange(database, whichOf(request))
        if ('refused' in found)
          return reply.code(changeRefusals[found.refused]).send({ error: found.refused })
        const form = await findForm(database, found.slug, (request.query as { version: number }).version)
        return form ? receive(request, reply, form) : reply.code(404).send({ error: 'not_found' })
      },
    )

  app.delete(
    '/api/files/:id',
    {
      config: { access: 'respondent' },
      schema: {
        params: Type.Pick(File, ['id']),
        response: { 204: Type.Null(), 400: ApiError, 403: ApiError },
      },
    },
    async (request, reply) => {
      await forgetFile(database, request.params.id)
      return reply.code(204).send(null)
    },
  )

  const give = (reply: FastifyReply, file: SentFile | undefined) => {
    if (!file) return reply.code(404).send({ error: 'not_found' } satisfies ApiError)
    // It is never opened here: what it has inside would run as if it were a part of this application.
    return reply
      .type('application/octet-stream')
      .header('content-length', file.size)
      .header('content-disposition', `attachment; filename*=UTF-8''${encodeName(file.name)}`)
      .send(Readable.from(contentOf(database, file.id)))
  }

  app.get(
    '/api/submissions/:number/files/:id',
    { config: { access: 'signed-in' }, schema: { params: File } },
    async (request, reply) => {
      const { number: submission, id } = request.params
      return give(reply, await findFile(database, id, { submission, personId: personOf(request).id }))
    },
  )

  app.get(
    '/api/manage/forms/:slug/submissions/:number/files/:id',
    {
      config: { access: 'partial', readsSubmissions: true },
      schema: { params: Type.Interface([File], { slug: Type.String() }) },
    },
    async (request, reply) => {
      const { number: submission, id } = request.params
      return give(reply, await findFile(database, id, { submission, formId: formOf(request) }))
    },
  )
  done()
}

/** As https://www.rfc-editor.org/rfc/rfc8187 says. */
const encodeName = (name: string) =>
  encodeURIComponent(name.toWellFormed()).replaceAll(
    /['()*]/g,
    (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`,
  )
