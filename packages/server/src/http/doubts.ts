import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  DoubtList,
  DoubtNoticeChoice,
  DoubtReply,
  HelpOpinion,
  NewDoubt,
  RepliedDoubts,
} from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { chooseDoubtNotice, readDoubtNotices } from '../doubt-notices.ts'
import { ask, readDoubts, replyToDoubts } from '../doubts.ts'
import { findForm } from '../forms.ts'
import { sayOfHelp } from '../help-opinions.ts'
import type { Limit } from '../limits.ts'
import { formOf, personOf, whoAsks } from './access.ts'

interface Options {
  database: Database
  sendsEmail: boolean
  /** For what comes from the same network. */
  limits: { doubts: Limit; opinions: Limit }
}

const params = Type.Object({ slug: Type.String() })
const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
const refusedToAnswer = { ...refused, 404: ApiError, 409: ApiError, 410: ApiError, 429: ApiError }
const refusals = {
  invalid_request: 400,
  not_signed_in: 401,
  not_allowed: 403,
  not_taken: 409,
  suspended: 410,
  closed_by_institution: 410,
} as const
// Who only sees some of the submissions does not see them: a doubt is not of any submission.
const config = { access: 'viewer', readsSubmissions: true } as const

/** What who is answering a form asks about it, and what it is answered. */
export const doubtRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, sendsEmail, limits },
  done,
) => {
  app.post(
    '/api/forms/:slug/doubts',
    {
      config: { access: 'respondent' },
      // What somebody has written in a page, that can be a long text.
      bodyLimit: 256 * 1024,
      schema: {
        params,
        body: NewDoubt,
        response: { 204: Type.Null(), ...refusedToAnswer },
      },
    },
    async (request, reply) => {
      const {
        params: { slug },
        body,
        signedIn,
      } = request
      const wait = limits.doubts(whoAsks(request))
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      const { email: written, ...doubt } = body
      const email = written?.trim() ? readEmail(written) : undefined
      if (written?.trim() && !email) return reply.code(400).send({ error: 'invalid_request' })
      const found = await findForm(database, slug, doubt.version)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const asked = { ...doubt, ...(email && { email }) }
      const reason = await ask(database, found, asked, { personId: signedIn?.id, sendsEmail })
      return reason ? reply.code(refusals[reason]).send({ error: reason }) : reply.code(204).send(null)
    },
  )

  app.post(
    '/api/forms/:slug/help',
    {
      config: { access: 'respondent' },
      schema: { params, body: HelpOpinion, response: { 204: Type.Null(), ...refusedToAnswer } },
    },
    async (request, reply) => {
      const {
        params: { slug },
        body,
        signedIn,
      } = request
      const wait = limits.opinions(whoAsks(request))
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      const found = await findForm(database, slug, body.version)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const reason = await sayOfHelp(database, found, body, signedIn?.id)
      return reason ? reply.code(refusals[reason]).send({ error: reason }) : reply.code(204).send(null)
    },
  )

  app.get(
    '/api/manage/forms/:slug/doubts',
    { config, schema: { params, response: { 200: DoubtList, ...refused } } },
    async (request) => ({
      ...(await readDoubts(database, formOf(request), sendsEmail)),
      ...(sendsEmail && {
        notices: await readDoubtNotices(database, formOf(request), personOf(request).id),
      }),
    }),
  )

  app.put(
    '/api/manage/forms/:slug/doubts/notice',
    {
      config,
      schema: { params, body: DoubtNoticeChoice, response: { 204: Type.Null(), ...refused, 409: ApiError } },
    },
    async (request, reply) => {
      const { isNotified } = request.body
      const isDone = await chooseDoubtNotice(database, formOf(request), personOf(request).id, isNotified)
      return isDone ? reply.code(204).send(null) : reply.code(409).send({ error: 'cannot_be_notified' })
    },
  )

  app.post(
    '/api/manage/forms/:slug/doubts/replies',
    { config, schema: { params, body: DoubtReply, response: { 200: RepliedDoubts, ...refused } } },
    async (request, reply) => {
      const { body } = request
      if (body.answer !== undefined && !body.answer.trim())
        return reply.code(400).send({ error: 'invalid_request' })
      const replying = { formId: formOf(request), personId: personOf(request).id, sendsEmail }
      return { done: await replyToDoubts(database, replying, body) }
    },
  )
  done()
}
