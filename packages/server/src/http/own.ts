import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  AnsweredForm,
  ApiError,
  ChangeableForm,
  ChangeReceipt,
  OwnSubmissionList,
  SubmissionChange,
} from '@kforms/api'
import { Type } from 'typebox'
import { changeSubmission, openToChange } from '../changes.ts'
import type { Database } from '../database.ts'
import { networkOf } from '../limits.ts'
import { findOwn, listOwn, type Own } from '../own-submissions.ts'
import { personOf } from './access.ts'
import type { SubmissionLimits } from './forms.ts'

interface Options {
  database: Database
  limits: SubmissionLimits
  sendsEmail: boolean
}

const params = Type.Object({ number: Type.String() })
export const changeRefusals = {
  not_found: 404,
  not_changeable: 409,
  closed: 410,
  invalid_answers: 422,
  files_gone: 422,
} as const
const datesOf = ({ submittedAt, closesAt }: Pick<Own, 'submittedAt' | 'closesAt'>) => ({
  submittedAt: submittedAt.toISOString(),
  ...(closesAt && { closesAt: closesAt.toISOString() }),
})

/** What each person has sent. */
export const ownRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, limits, sendsEmail },
  done,
) => {
  app.get(
    '/api/submissions',
    { config: { access: 'signed-in' }, schema: { response: { 200: OwnSubmissionList, 401: ApiError } } },
    async (request) => {
      const found = await listOwn(database, personOf(request).id)
      return {
        submissions: found.map(({ number, title, changes, scoreState, ...dates }) => ({
          number,
          title,
          changes,
          ...(scoreState && { scoreState }),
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
      const { number, changes, changedAt, form, score, scoreState, comment, comments, answers, language } =
        found
      return reply.send({
        number,
        changes,
        form,
        ...(score && { score }),
        ...(scoreState && { scoreState }),
        ...(comment && { comment }),
        ...(comments && { comments }),
        answers,
        ...datesOf(found),
        ...(changedAt && { changedAt: changedAt.toISOString() }),
        ...(language && { language }),
      })
    },
  )

  app.get(
    '/api/submissions/:number/change',
    {
      config: { access: 'signed-in' },
      schema: {
        params,
        response: { 200: ChangeableForm, 401: ApiError, 404: ApiError, 409: ApiError, 410: ApiError },
      },
    },
    async (request, reply) => {
      const found = await openToChange(database, personOf(request).id, request.params.number)
      if ('refused' in found) {
        reply.code(changeRefusals[found.refused])
        return { error: found.refused }
      }
      const { submittedAt, closesAt, language, ...rest } = found
      return { ...rest, ...datesOf({ submittedAt, closesAt }), ...(language && { language }) }
    },
  )

  app.put(
    '/api/submissions/:number',
    {
      config: { access: 'signed-in' },
      schema: {
        params,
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
      const { id } = personOf(request)
      const result = await changeSubmission(database, id, request.params.number, request.body, sendsEmail)
      if ('refused' in result) {
        reply.code(changeRefusals[result.refused])
        return { error: result.refused }
      }
      return result
    },
  )
  done()
}
