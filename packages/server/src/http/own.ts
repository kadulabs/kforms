import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  AnsweredForm,
  ApiError,
  ChangeableForm,
  ChangeReceipt,
  OwnSubmissionList,
  Reply,
  SubmissionChange,
  Withdrawal,
} from '@kaduforms/api'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import { changeSubmission, openToChange, type Which } from '../changes.ts'
import type { Database } from '../database.ts'
import { networkOf } from '../limits.ts'
import { findByCode, findOwn, listOwn, type Own, type OwnWithAnswers } from '../own-submissions.ts'
import { withdraw } from '../withdrawals.ts'
import { personOf } from './access.ts'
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
  changedAt,
  form,
  score,
  comment,
  comments,
  stateChanges,
  amendments,
  correction,
  canWithdraw,
  again,
  told,
  answers,
  language,
}: OwnWithAnswers): Reply => ({
  number,
  submittedAt: submittedAt.toISOString(),
  ...(changedAt && { changedAt: changedAt.toISOString() }),
  form,
  ...(score && { score }),
  ...(comment && { comment }),
  ...(comments && { comments }),
  ...(stateChanges && { stateChanges }),
  ...(amendments && { amendments }),
  ...(correction && { correction }),
  ...(canWithdraw && { canWithdraw }),
  ...(again && { again }),
  ...(told && { told }),
  answers,
  ...(language && { language }),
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
      const found = await listOwn(database, personOf(request).id)
      return {
        submissions: found.map(({ number, title, language, changes, scoreState, state, ...dates }) => ({
          number,
          title,
          language,
          changes,
          ...(scoreState && { scoreState }),
          ...(state && { state }),
          ...datesOf(dates),
        })),
      }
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
        response: { 200: Reply, 404: ApiError },
      },
    },
    async (request, reply) => {
      const found = await findByCode(database, request.params.code)
      return found ? reply.send(answered(found)) : reply.code(404).send({ error: 'not_found' })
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
        const { submittedAt, closesAt, language, ...rest } = found
        return { ...rest, ...datesOf({ submittedAt, closesAt }), ...(language && { language }) }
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
        const wait = limits.network(networkOf(request.ip))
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
        const wait = limits.network(networkOf(request.ip))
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
  }
  done()
}
