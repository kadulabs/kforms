import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  AttemptAnswers,
  AttemptId,
  NewAttempt,
  type Receipt,
  RunningAttempt,
  SavedAttempt,
  SentAttempt,
} from '@kaduforms/api'
import { whyFull } from '@kaduforms/core'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import {
  findAttempt,
  finishAttempt,
  type RunningAttempt as Running,
  type SentAttempt as Sent,
  readAttempt,
  runningAttempt,
  saveAttempt,
  startAttempt,
} from '../attempts.ts'
import type { Database } from '../database.ts'
import { doubtsFor } from '../doubts.ts'
import { findForm } from '../forms.ts'
import { createLimit } from '../limits.ts'
import { offerNext } from '../next-forms.ts'
import { withPlacesNow } from '../places.ts'
import type { Person } from '../sessions.ts'
import { whyNot } from '../submissions.ts'
import { whoAsks } from './access.ts'
import { refusals, type SubmissionLimits } from './forms.ts'

interface Options {
  database: Database
  limits: SubmissionLimits
  sendsEmail: boolean
  timeZone: string
}

const tooMany = (reply: FastifyReply, wait: number) =>
  reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })

const refused = { 401: ApiError, 404: ApiError, 429: ApiError }

/** What is being answered with a time limit. */
export const attemptRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, limits, sendsEmail, timeZone },
  done,
) => {
  /** In each one, while it is being answered: it is much more than what somebody can write. */
  const changes = createLimit(1200, 600)

  app.post(
    '/api/forms/:slug/attempts',
    {
      config: { access: 'respondent' },
      schema: {
        params: Type.Object({ slug: Type.String() }),
        body: NewAttempt,
        response: { 200: RunningAttempt, 403: ApiError, 409: ApiError, 410: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { body, signedIn } = request
      const { slug } = request.params
      const wait = limits.network(whoAsks(request)) ?? limits.form(slug, 0)
      if (wait !== undefined) return tooMany(reply, wait)
      const form = await findForm(database, slug)
      if (!form) return reply.code(404).send({ error: 'not_found' })
      const reason = await whyNot(database, form, signedIn?.id)
      if (reason) return reply.code(refusals[reason]).send({ error: reason })
      const { needsAccount, isAnonymous, timeLimit } = form
      const isNamed = needsAccount && !isAnonymous
      if (timeLimit === null || (isNamed && body.isAnonymous !== false))
        return reply.code(409).send({ error: 'conditions_changed' })
      const isStarted = isNamed && signedIn && (await runningAttempt(database, form.formId, signedIn.id))
      if (!isStarted && whyFull(await withPlacesNow(database, form.form, form.formId)))
        return reply.code(409).send({ error: 'full' })
      const id = await startAttempt(database, form.formId, {
        personId: signedIn?.id,
        language: body.language,
        invitation: body.invitation,
      })
      const started = id && (await readAttempt(database, id, sendsEmail))
      // Something has happened just now: the next time that it asks, it will know what.
      if (!started || 'receipt' in started) return reply.code(409).send({ error: 'conditions_changed' })
      if (!isStarted) limits.form(slug)
      return reply.send(await toRunning(started, signedIn))
    },
  )

  const toRunning = async (
    { needsAccount, isAnonymous, isOnce, ...attempt }: Running,
    person: Person | undefined,
  ): Promise<RunningAttempt> => {
    const personId = needsAccount ? person?.id : undefined
    const doubts = await doubtsFor(database, attempt.slug, { personId, sendsEmail })
    return {
      ...attempt,
      ...(needsAccount && person && { respondent: { ...person, isAnonymous, isOnce } }),
      ...(doubts && { doubts }),
    }
  }

  const toSent = async ({ receipt, ...sent }: Sent, id: string): Promise<SentAttempt> => {
    const next = await offerNext(database, id)
    return { ...sent, receipt: { ...toReceipt(receipt), ...(next.length > 0 && { next }) } }
  }

  /** Only for who has begun it, that may have signed out since then. */
  const refuseOthers = async (
    { params, signedIn }: FastifyRequest<{ Params: AttemptId }>,
    reply: FastifyReply,
  ) => {
    const found = await findAttempt(database, params.id)
    if (found && (found.personId === null || found.personId === signedIn?.id)) return undefined
    const [status, error] = found && !signedIn ? [401, 'not_signed_in'] : [404, 'not_found']
    return reply.code(status).send({ error } satisfies ApiError)
  }
  const limitChanges = async ({ params }: FastifyRequest<{ Params: AttemptId }>, reply: FastifyReply) => {
    const wait = changes(params.id)
    return wait === undefined ? undefined : tooMany(reply, wait)
  }

  app.get(
    '/api/attempts/:id',
    {
      config: { access: 'respondent' },
      schema: {
        params: AttemptId,
        response: { 200: Type.Union([RunningAttempt, SentAttempt]), ...refused },
      },
      preHandler: refuseOthers,
    },
    async ({ params: { id }, signedIn }, reply) => {
      const found = await readAttempt(database, id, sendsEmail)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      return reply.send('receipt' in found ? await toSent(found, id) : await toRunning(found, signedIn))
    },
  )

  app.put(
    '/api/attempts/:id',
    {
      config: { access: 'respondent' },
      schema: {
        params: AttemptId,
        body: AttemptAnswers,
        response: { 200: SavedAttempt, 410: ApiError, ...refused },
      },
      preHandler: [limitChanges, refuseOthers],
    },
    async ({ params: { id }, body }, reply) => {
      const secondsLeft = await saveAttempt(database, id, body)
      return secondsLeft === undefined
        ? reply.code(410).send({ error: 'time_over' })
        : reply.send({ secondsLeft })
    },
  )

  app.post(
    '/api/attempts/:id/finish',
    {
      config: { access: 'respondent' },
      schema: {
        params: AttemptId,
        body: AttemptAnswers,
        response: { 200: SentAttempt, 409: ApiError, 410: ApiError, 422: ApiError, ...refused },
      },
      preHandler: [limitChanges, refuseOthers],
    },
    async ({ params: { id }, body }, reply) => {
      const result = await finishAttempt(database, id, { ...body, sendsEmail, timeZone })
      if ('refused' in result) return reply.code(refusals[result.refused]).send({ error: result.refused })
      return reply.send(await toSent(result, id))
    },
  )
  done()
}

export const toReceipt = ({ submittedAt, ...receipt }: Sent['receipt']): Receipt => ({
  ...receipt,
  submittedAt: submittedAt.toISOString(),
})
