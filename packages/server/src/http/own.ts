import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  AnsweredForm,
  ApiError,
  ChangeableForm,
  ChangeReceipt,
  JoinedRequest,
  NewMessage,
  OwnSubmissionList,
  Reply,
  SubmissionChange,
  Withdrawal,
} from '@kaduforms/api'
import { slugFrom, wordsOf } from '@kaduforms/core'
import type { FastifyRequest } from 'fastify'
import { Readable } from 'node:stream'
import { Type } from 'typebox'
import { changeSubmission, openToChange, type Which } from '../changes.ts'
import { writeToUnit } from '../conversation.ts'
import type { Database } from '../database.ts'
import { doubtsFor, listAsked } from '../doubts.ts'
import { formats, timeIn } from '../downloads/index.ts'
import { findJoined } from '../joining.ts'
import { listOwnFiles, writeOwnSheets } from '../downloads/own.ts'
import { writeZip } from '../downloads/zip.ts'
import { sizeOfSent } from '../files.ts'
import { listMissing } from '../own-missing.ts'
import { findByCode, findOwn, listOwn, type Own, type OwnWithAnswers, readOwn } from '../own-submissions.ts'
import { withdraw } from '../withdrawals.ts'
import { personOf, whoAsks } from './access.ts'
import type { SubmissionLimits } from './forms.ts'

interface Options {
  database: Database
  limits: SubmissionLimits
  sendsEmail: boolean
  timeZone: string
}

const params = Type.Object({ number: Type.String() })
export const changeRefusals = {
  not_found: 404,
  not_changeable: 409,
  closed: 410,
  invalid_answers: 422,
  files_gone: 422,
  nothing_changed: 422,
  full: 409,
  changed: 409,
  too_many_requests: 429,
} as const
/** With an account, each one what it has sent. With the link of a request, only that one, and while it has to be corrected. */
export const waysToChange = [
  {
    path: '/api/submissions/:number',
    access: 'signed-in',
    params,
    whichOf: (request: FastifyRequest): Which => ({
      personId: personOf(request).id,
      number: (request.params as { number: string }).number,
    }),
  },
  {
    path: '/api/replies/:code',
    access: 'public',
    params: Type.Object({ code: Type.String() }),
    whichOf: (request: FastifyRequest): Which => ({ code: (request.params as { code: string }).code }),
  },
] as const
const datesOf = ({ submittedAt, closesAt }: Pick<Own, 'submittedAt' | 'closesAt'>) => ({
  submittedAt: submittedAt.toISOString(),
  ...(closesAt && { closesAt: closesAt.toISOString() }),
})

const answered = ({
  number,
  submittedAt,
  isReceived,
  changedAt,
  form,
  score,
  comment,
  comments,
  stateChanges,
  amendments,
  correction,
  canWithdraw,
  messages,
  canWrite,
  again,
  told,
  letters,
  next,
  follows,
  followedBy,
  answers,
  language,
}: OwnWithAnswers): Reply => ({
  number,
  submittedAt: submittedAt.toISOString(),
  ...(isReceived && { isReceived }),
  ...(changedAt && { changedAt: changedAt.toISOString() }),
  form,
  ...(score && { score }),
  ...(comment && { comment }),
  ...(comments && { comments }),
  ...(stateChanges && { stateChanges }),
  ...(amendments && { amendments }),
  ...(correction && { correction }),
  ...(canWithdraw && { canWithdraw }),
  ...(messages && { messages }),
  ...(canWrite && { canWrite }),
  ...(again && { again }),
  ...(told && { told }),
  ...(letters && { letters }),
  ...(next && { next }),
  ...(follows && { follows }),
  ...(followedBy && { followedBy }),
  answers,
  ...(language && { language }),
})

/** All that is kept, with the form of each one: it says what each answer is of. */
const asData = (found: OwnWithAnswers[]) => ({
  submissions: found.map((each) => {
    const {
      again: _again,
      canWithdraw: _canWithdraw,
      canWrite: _canWrite,
      letters: _letters,
      ...rest
    } = answered(each)
    return { ...rest, ...(each.state && { state: each.state }) }
  }),
})

const OwnDownloadQuery = Type.Object({
  lang: Type.Optional(Type.String({ description: 'The one of the titles, and of the forms that have it' })),
  timeZone: Type.Optional(Type.String({ description: 'Such as `Europe/Madrid`' })),
})

/** What each person has sent. */
export const ownRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, limits, sendsEmail, timeZone },
  done,
) => {
  app.get(
    '/api/submissions',
    { config: { access: 'signed-in' }, schema: { response: { 200: OwnSubmissionList, 401: ApiError } } },
    async (request) => {
      const { id } = personOf(request)
      const [found, filesSize, missing, doubts] = await Promise.all([
        listOwn(database, id),
        sizeOfSent(database, id),
        listMissing(database, id),
        listAsked(database, id),
      ])
      return {
        ...(filesSize > 0 && { filesSize }),
        ...(missing.length > 0 && { missing }),
        ...(doubts.length > 0 && { doubts }),
        submissions: found.map(
          ({ number, isReceived, title, language, changes, scoreState, state, ...dates }) => ({
            number,
            ...(isReceived && { isReceived }),
            title,
            language,
            changes,
            ...(scoreState && { scoreState }),
            ...(state && { state }),
            ...datesOf(dates),
          }),
        ),
      }
    },
  )

  for (const extension of ['xlsx', 'json', 'zip'] as const)
    app.get(
      `/api/submissions.${extension}`,
      { config: { access: 'signed-in' }, schema: { querystring: OwnDownloadQuery } },
      async (request, reply) => {
        const { lang = 'es', timeZone: where } = request.query
        const localTime = timeIn(where)
        if (!localTime) return reply.code(400).send({ error: 'invalid_request' } satisfies ApiError)
        const { id } = personOf(request)
        const found = await readOwn(database, id)
        const name = slugFrom(wordsOf(lang).sent.title)
        reply.header('content-disposition', `attachment; filename="${name}.${extension}"`)
        if (extension === 'xlsx')
          return reply.type(formats.xlsx.type).send(writeOwnSheets(found, lang, localTime))
        if (extension === 'json')
          return reply.type(formats.json.type).send(JSON.stringify(asData(found), undefined, 2))
        const { size, content } = writeZip(await listOwnFiles(database, id, found, lang, localTime))
        return reply.type('application/zip').header('content-length', size).send(Readable.from(content()))
      },
    )

  app.get(
    '/api/submissions/:number',
    {
      config: { access: 'signed-in' },
      schema: { params, response: { 200: AnsweredForm, 401: ApiError, 404: ApiError } },
    },
    async (request, reply) => {
      const found = await findOwn(database, personOf(request).id, request.params.number)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const { changes, scoreState, state } = found
      return reply.send({
        ...answered(found),
        ...datesOf(found),
        changes,
        ...(scoreState && { scoreState }),
        ...(state && { state }),
      })
    },
  )

  // It arrives by email, or it is seen once it is sent, and it does not ask for any account: who has it can read it.
  app.get(
    '/api/replies/:code',
    {
      config: { access: 'public' },
      schema: {
        params: Type.Object({ code: Type.String() }),
        response: { 200: Reply, 404: ApiError, 410: JoinedRequest },
      },
    },
    async (request, reply) => {
      const found = await findByCode(database, request.params.code)
      if (found) return reply.send(answered(found))
      const joined = await findJoined(database, request.params.code)
      return joined ? reply.code(410).send(joined) : reply.code(404).send({ error: 'not_found' })
    },
  )

  for (const { path, access, params: keys, whichOf } of waysToChange) {
    app.get(
      `${path}/change`,
      {
        config: { access },
        schema: {
          params: keys,
          response: { 200: ChangeableForm, 401: ApiError, 404: ApiError, 409: ApiError, 410: ApiError },
        },
      },
      async (request, reply) => {
        const found = await openToChange(database, whichOf(request))
        if ('refused' in found) {
          reply.code(changeRefusals[found.refused])
          return { error: found.refused }
        }
        const { submittedAt, closesAt, language, helpOf, ...rest } = found
        const doubts = await doubtsFor(database, found.slug, { personId: request.signedIn?.id, sendsEmail })
        return {
          ...rest,
          ...datesOf({ submittedAt, closesAt }),
          ...(helpOf !== null && { helpOf }),
          ...(language && { language }),
          ...(doubts && { doubts }),
        }
      },
    )

    app.put(
      path,
      {
        config: { access },
        schema: {
          params: keys,
          body: SubmissionChange,
          response: {
            200: ChangeReceipt,
            401: ApiError,
            403: ApiError,
            404: ApiError,
            409: ApiError,
            410: ApiError,
            422: ApiError,
            429: ApiError,
          },
        },
      },
      async (request, reply) => {
        const wait = limits.network(whoAsks(request))
        if (wait !== undefined) {
          reply.code(429).header('retry-after', wait)
          return { error: 'too_many_requests' }
        }
        const result = await changeSubmission(database, whichOf(request), request.body, {
          sendsEmail,
          timeZone,
        })
        if ('refused' in result) {
          reply.code(changeRefusals[result.refused])
          return { error: result.refused }
        }
        return result
      },
    )

    app.put(
      `${path}/withdrawal`,
      {
        config: { access },
        schema: {
          params: keys,
          body: Withdrawal,
          response: {
            200: Type.Object({}),
            400: ApiError,
            401: ApiError,
            403: ApiError,
            404: ApiError,
            410: ApiError,
            429: ApiError,
          },
        },
      },
      async (request, reply) => {
        const wait = limits.network(whoAsks(request))
        if (wait !== undefined) {
          reply.code(429).header('retry-after', wait)
          return { error: 'too_many_requests' }
        }
        const refused = await withdraw(database, whichOf(request), request.body.message)
        if (refused) {
          reply.code(changeRefusals[refused])
          return { error: refused }
        }
        return {}
      },
    )

    app.post(
      `${path}/messages`,
      {
        config: { access },
        schema: {
          params: keys,
          body: NewMessage,
          response: {
            201: Type.Object({}),
            400: ApiError,
            401: ApiError,
            403: ApiError,
            404: ApiError,
            409: ApiError,
            410: ApiError,
            429: ApiError,
          },
        },
      },
      async (request, reply) => {
        const wait = limits.network(whoAsks(request))
        const refused =
          wait === undefined
            ? await writeToUnit(database, whichOf(request), request.body)
            : 'too_many_requests'
        if (refused === 'too_many_requests') reply.header('retry-after', wait ?? 3600)
        if (refused) {
          reply.code(changeRefusals[refused])
          return { error: refused }
        }
        reply.code(201)
        return {}
      },
    )
  }
  done()
}
