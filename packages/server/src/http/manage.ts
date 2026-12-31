import { Readable } from 'node:stream'
import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  Allowlist,
  ApiError,
  byChange,
  byDate,
  FormSettings,
  ManagedForm,
  ManagedFormList,
  ManagedSubmission,
  type Member,
  MemberList,
  MemberSettings,
  NewAllowed,
  NewMember,
  SubmissionQuery,
  SubmissionTable,
} from '@kforms/api'
import { readEmail } from '@kforms/core'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import { allow, groupsToAllow, listAllowed, stopAllowing } from '../allowlist.ts'
import type { Database } from '../database.ts'
import { listAttached } from '../downloads/attached.ts'
import { type Download, formats, localTimeIn } from '../downloads/index.ts'
import { writeZip } from '../downloads/zip.ts'
import { listFormsOf, type ManagedForm as Listed } from '../forms.ts'
import { chooseNotice } from '../notices.ts'
import { changeSettings } from '../publishing.ts'
import { filesOf, readTable, search } from '../received.ts'
import { listMembers, share, stopSharing } from '../sharing.ts'
import { listTrash } from '../trash.ts'
import { formOf, personOf } from './access.ts'
import { termOf } from './term.ts'

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError }
const pageSize = 50
const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** What somebody can do with its forms, and with the ones that others have shared with it. */
export const manageRoutes: FastifyPluginCallbackTypebox<{ database: Database; sendsEmail: boolean }> = (
  app,
  { database, sendsEmail },
  done,
) => {
  const toManagedForm = ({
    short,
    template,
    lastSubmissionAt,
    notified,
    opensAt,
    closesAt,
    closedMessage,
    finalMessage,
    timeLimit,
    languages,
    ...form
  }: Listed): ManagedForm => ({
    ...form,
    ...(short !== null && { short }),
    ...(form.isOwn && template !== null && { template }),
    ...termOf({ opensAt, closesAt }),
    ...(closedMessage !== null && { closedMessage }),
    ...(finalMessage !== null && { finalMessage }),
    ...(timeLimit !== null && { timeLimit }),
    ...(lastSubmissionAt && { lastSubmissionAt: lastSubmissionAt.toISOString() }),
    ...(form.isOwn && { languages }),
    ...(sendsEmail && form.isOwn && { notified }),
  })
  const readForm = async (request: FastifyRequest) => {
    const [form] = await listFormsOf(database, personOf(request).id, formOf(request))
    return toManagedForm(form!)
  }

  app.get(
    '/api/manage/forms',
    { config: { access: 'signed-in' }, schema: { response: { 200: ManagedFormList, 401: ApiError } } },
    async (request) => {
      const { id } = personOf(request)
      const [forms, trash] = await Promise.all([listFormsOf(database, id), listTrash(database, id)])
      return { forms: forms.map(toManagedForm), trashed: trash.length }
    },
  )

  app.get(
    '/api/manage/forms/:slug',
    { config: { access: 'viewer' }, schema: { params, response: { 200: ManagedForm, ...refused } } },
    readForm,
  )

  app.patch(
    '/api/manage/forms/:slug',
    {
      config: { access: 'owner' },
      schema: {
        params,
        body: FormSettings,
        response: { 200: ManagedForm, 400: ApiError, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const problem = await changeSettings(database, formOf(request), request.body)
      if (problem) return reply.code(problem === 'wrong_dates' ? 422 : 409).send({ error: problem })
      return reply.send(await readForm(request))
    },
  )

  app.get(
    '/api/manage/forms/:slug/submissions',
    {
      config: { access: 'viewer' },
      schema: {
        params,
        querystring: Type.Interface([SubmissionQuery], {
          page: Type.Optional(Type.Integer({ minimum: 1 })),
        }),
        response: { 200: SubmissionTable, 400: ApiError, ...refused },
      },
    },
    async (request) => {
      const table = await readTable(database, formOf(request))
      const found = searchAs(table, request.query)
      const page = Math.min(request.query.page ?? 1, pageOf(Math.max(found.length - 1, 0)))
      const files = found.flatMap((each) => filesOf(table, each))
      return {
        columns: table.columns,
        hasChanges: table.hasChanges,
        hasPeople: table.hasPeople,
        hasLanguages: table.hasLanguages,
        submissions: found
          .slice((page - 1) * pageSize, page * pageSize)
          .map(({ number, submittedAt, changedAt, person, language, texts }) => ({
            number,
            submittedAt: submittedAt.toISOString(),
            ...(changedAt && { changedAt: changedAt.toISOString() }),
            ...(person && { person }),
            ...(language && { language }),
            texts,
          })),
        total: table.submissions.length,
        found: found.length,
        page,
        pageSize,
        ...(files.length > 0 && { filesSize: files.reduce((sum, { file }) => sum + file.size, 0) }),
      }
    },
  )

  app.get(
    '/api/manage/forms/:slug/submissions/:number',
    {
      config: { access: 'viewer' },
      schema: {
        params: Type.Object({ slug: Type.String(), number: Type.String() }),
        querystring: SubmissionQuery,
        response: { 200: ManagedSubmission, 400: ApiError, 404: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const table = await readTable(database, formOf(request))
      const isIt = ({ number }: { number: string }) => number === request.params.number
      const submission = table.submissions.find(isIt)
      if (!submission) {
        reply.code(404)
        return { error: 'not_found' }
      }
      const found = searchAs(table, request.query)
      const index = found.findIndex(isIt)
      const [previous, next] = [found[index - 1]?.number, found[index + 1]?.number]
      return {
        number: submission.number,
        submittedAt: submission.submittedAt.toISOString(),
        ...(submission.startedAt && { startedAt: submission.startedAt.toISOString() }),
        ...(submission.changedAt && { changedAt: submission.changedAt.toISOString() }),
        ...(submission.isTimeOver && { isTimeOver: true }),
        ...(submission.person && { person: submission.person }),
        ...(submission.language && { language: submission.language }),
        form: table.versions.get(submission.version)!,
        answers: submission.answers,
        ...(index >= 0 && {
          place: {
            position: index + 1,
            found: found.length,
            page: pageOf(index),
            ...(previous && { previous }),
            ...(next && { next }),
          },
        }),
      }
    },
  )

  const DownloadQuery = Type.Interface([SubmissionQuery], {
    timeZone: Type.Optional(Type.String({ description: 'Such as `Europe/Madrid`' })),
  })
  const asDownload = { config: { access: 'viewer' }, schema: { params, querystring: DownloadQuery } } as const
  const download = async (request: FastifyRequest): Promise<Omit<Download, 'slug'> | undefined> => {
    const query = request.query as SubmissionQuery & { timeZone?: string }
    const localTime = timeIn(query.timeZone)
    if (!localTime) return undefined
    const table = await readTable(database, formOf(request))
    return { table, submissions: searchAs(table, query), localTime }
  }

  for (const [extension, { type, write }] of Object.entries(formats))
    app.get(`/api/manage/forms/:slug/submissions.${extension}`, asDownload, async (request, reply) => {
      const { slug } = request.params
      const asked = await download(request)
      if (!asked) return reply.code(400).send({ error: 'invalid_request' } satisfies ApiError)
      return reply
        .type(type)
        .header('content-disposition', `attachment; filename="${slug}.${extension}"`)
        .send(write({ slug, ...asked }))
    })

  const FileQuery = Type.Interface([DownloadQuery], {
    question: Type.Optional(Type.String({ description: 'Only the files of this one' })),
  })
  app.get(
    '/api/manage/forms/:slug/submissions.zip',
    { config: { access: 'viewer' }, schema: { params, querystring: FileQuery } },
    async (request, reply) => {
      const asked = await download(request)
      if (!asked) return reply.code(400).send({ error: 'invalid_request' } satisfies ApiError)
      const { question } = request.query
      const { size, content } = writeZip(await listAttached(database, formOf(request), asked, question))
      return reply
        .type('application/zip')
        .header('content-length', size)
        .header('content-disposition', `attachment; filename="${request.params.slug}-ficheros.zip"`)
        .send(Readable.from(content()))
    },
  )

  const membersOf = async (formId: string): Promise<MemberList> => ({
    members: (await listMembers(database, formId)).map(({ name, isNotified, ...member }): Member => ({
      ...member,
      ...(name !== null && { name }),
      ...(sendsEmail && isNotified !== null && { isNotified }),
    })),
  })

  app.get(
    '/api/manage/forms/:slug/members',
    { config: { access: 'owner' }, schema: { params, response: { 200: MemberList, ...refused } } },
    (request) => membersOf(formOf(request)),
  )

  app.post(
    '/api/manage/forms/:slug/members',
    {
      config: { access: 'owner' },
      schema: { params, body: NewMember, response: { 200: MemberList, 422: ApiError, ...refused } },
    },
    async (request, reply) => {
      const email = readEmail(request.body.email)
      if (!email) {
        reply.code(422)
        return { error: 'not_an_email' }
      }
      await share(database, formOf(request), email)
      return membersOf(formOf(request))
    },
  )

  const memberParams = Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) })
  app.patch(
    '/api/manage/forms/:slug/members/:id',
    {
      config: { access: 'owner' },
      schema: {
        params: memberParams,
        body: MemberSettings,
        response: { 200: MemberList, 400: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      if (!sendsEmail || !(await chooseNotice(database, formOf(request), id, request.body.isNotified)))
        return reply.code(409).send({ error: 'cannot_be_notified' })
      return reply.send(await membersOf(formOf(request)))
    },
  )

  app.delete(
    '/api/manage/forms/:slug/members/:id',
    {
      config: { access: 'owner' },
      schema: {
        params: memberParams,
        response: { 200: MemberList, 400: ApiError, ...refused },
      },
    },
    async (request) => {
      await stopSharing(database, formOf(request), request.params.id)
      return membersOf(formOf(request))
    },
  )

  const allowlistOf = async (formId: string): Promise<Allowlist> => {
    const [allowed, groups] = await Promise.all([
      listAllowed(database, formId),
      groupsToAllow(database, formId),
    ])
    return {
      // First the groups, and then the people.
      allowed: allowed
        .toSorted(
          (a, b) =>
            Number(a.email !== null) - Number(b.email !== null) ||
            alphabet.compare(a.name ?? a.email!, b.name ?? b.email!),
        )
        .map(({ id, name, email, hasEntered }) => ({
          id,
          ...(name !== null && { name }),
          ...(email !== null && { email }),
          hasEntered,
        })),
      groups: groups.toSorted(alphabet.compare),
    }
  }

  app.get(
    '/api/manage/forms/:slug/allowlist',
    { config: { access: 'owner' }, schema: { params, response: { 200: Allowlist, ...refused } } },
    (request) => allowlistOf(formOf(request)),
  )

  app.post(
    '/api/manage/forms/:slug/allowlist',
    {
      config: { access: 'owner' },
      schema: {
        params,
        body: NewAllowed,
        response: { 200: Allowlist, 400: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const emails = (request.body.emails ?? []).map(readEmail)
      const group = request.body.group?.trim()
      if (emails.includes(undefined)) return reply.code(422).send({ error: 'not_an_email' })
      if (group === '') return reply.code(422).send({ error: 'not_a_group' })
      await allow(database, formOf(request), { emails: emails as string[], ...(group && { group }) })
      return reply.send(await allowlistOf(formOf(request)))
    },
  )

  app.delete(
    '/api/manage/forms/:slug/allowlist/:id',
    {
      config: { access: 'owner' },
      schema: { params: memberParams, response: { 200: Allowlist, 400: ApiError, ...refused } },
    },
    async (request) => {
      await stopAllowing(database, formOf(request), request.params.id)
      return allowlistOf(formOf(request))
    },
  )
  done()
}

/** The page of what is in a position, that begins in 0. */
const pageOf = (index: number) => Math.floor(index / pageSize) + 1

/** Without saying the order, the last ones first. */
const searchAs = (table: Parameters<typeof search>[0], { search: text = '', sort, order }: SubmissionQuery) =>
  search(table, text, {
    by: sort ?? byDate,
    isDescending: order ? order === 'desc' : [byDate, byChange].includes(sort ?? byDate),
  })

function timeIn(timeZone = 'UTC') {
  try {
    return localTimeIn(timeZone)
  } catch {
    return undefined
  }
}
