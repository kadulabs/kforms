import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  AnswerToCheck,
  ApiError,
  CheckedAnswer,
  FormList,
  PublishedForm,
  Receipt,
  RefusedForm,
  Submission,
  TimedForm,
} from '@kaduforms/api'
import { asOffered, type Form, offeredScore, tryAnswer, whyFull } from '@kaduforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { runningAttempt } from '../attempts.ts'
import { doubtsFor } from '../doubts.ts'
import { findForm, type FormVersion, listForms, messageOf } from '../forms.ts'
import { whoAsks } from './access.ts'
import { termOf } from './term.ts'
import type { Limit } from '../limits.ts'
import { offerNext } from '../next-forms.ts'
import { lastOwn, listReceived } from '../own-submissions.ts'
import { withPlacesNow } from '../places.ts'
import { submit, whyNot } from '../submissions.ts'

export interface SubmissionLimits {
  /** For each person or, if it has not signed in, for all that comes from the same network. */
  network: Limit
  /** For all that is kept in the same form, wherever it comes from. What is refused would leave the others without being able to send. */
  form: Limit
}

interface Options {
  database: Database
  limits: SubmissionLimits
  sendsEmail: boolean
  timeZone: string
}

const params = Type.Object({ slug: Type.String() })
export const refusals = {
  not_signed_in: 401,
  not_allowed: 403,
  not_found: 404,
  key_already_used: 409,
  already_answered: 409,
  conditions_changed: 409,
  not_started: 409,
  full: 409,
  complete: 409,
  closed: 410,
  closed_by_institution: 410,
  delivered: 410,
  suspended: 410,
  not_open_yet: 410,
  invalid_answers: 422,
  files_gone: 422,
} as const

export const formRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, limits, sendsEmail, timeZone },
  done,
) => {
  app.get(
    '/api/forms',
    { config: { access: 'respondent' }, schema: { response: { 200: FormList } } },
    ({ signedIn }) => listForms(database, signedIn?.id),
  )

  app.get(
    '/api/forms/:slug',
    {
      config: { access: 'respondent' },
      schema: {
        params,
        response: { 200: Type.Union([PublishedForm, TimedForm, RefusedForm]), 404: ApiError },
      },
    },
    async ({ params: { slug: asked }, signedIn }, reply) => {
      const found = await findForm(database, asked)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const { slug, version, needsAccount, isAnonymous, isOnce, timeLimit: minutes } = found
      const form = await withPlacesNow(database, found.form, found.formId)
      const isNamed = needsAccount && signedIn !== undefined
      const attempt =
        isNamed && minutes !== null ? await runningAttempt(database, found.formId, signedIn.id) : undefined
      const reason = (await whyNot(database, found, signedIn?.id)) ?? (attempt ? undefined : whyFull(form))
      const own =
        reason === 'already_answered' ? await lastOwn(database, signedIn!.id, found.formId) : undefined
      const received =
        reason === 'delivered' && signedIn
          ? await listReceived(database, signedIn.id, found.formId)
          : undefined
      if (reason)
        return reply.send({
          slug,
          reason,
          ...(reason === 'not_signed_in' && { isAnonymous }),
          ...(own && {
            own: {
              number: own.number,
              submittedAt: own.submittedAt.toISOString(),
              canChange: own.changes === 'open',
            },
          }),
          ...(needsAccount && signedIn && { personId: signedIn.id }),
          ...(reason === 'already_answered' && isAnonymous && minutes !== null && { isMaybeRunning: true }),
          ...(received && {
            received: received.map(({ number, submittedAt }) => ({
              number,
              submittedAt: submittedAt.toISOString(),
            })),
          }),
          ...((reason === 'not_allowed' || received) && { account: signedIn!.email }),
          ...(reason === 'not_open_yet' && termOf(found)),
          ...(reason === 'closed' && messageOf(form, found.closedMessage, found.closedMessageIn)),
          ...outlineOf(form, reason),
        })
      const respondent = isNamed && { ...signedIn, isAnonymous, isOnce }
      const { closesAt } = termOf(found)
      const score = scoreIn(found)
      if (minutes !== null)
        return reply.send({
          slug,
          minutes,
          available: Math.min(minutes, minutesUntil(found.closesAt)),
          ...(closesAt && { closesAt }),
          ...(respondent && { respondent }),
          ...(attempt && { attempt }),
          ...(score && { score }),
          ...outlineOf(form),
        })
      const doubts = found.takesDoubts
        ? await doubtsFor(database, slug, { personId: isNamed ? signedIn.id : undefined, sendsEmail })
        : undefined
      return reply.send({
        slug,
        version,
        ...(found.helpOf !== null && { helpOf: found.helpOf }),
        form: asOffered(form),
        ...(score && { score }),
        ...(closesAt && { closesAt }),
        ...(respondent && { respondent }),
        ...(doubts && { doubts }),
      })
    },
  )

  app.post(
    '/api/forms/:slug/checks',
    {
      config: { access: 'respondent' },
      schema: {
        params,
        body: AnswerToCheck,
        response: {
          200: CheckedAnswer,
          401: ApiError,
          403: ApiError,
          404: ApiError,
          409: ApiError,
          410: ApiError,
          422: ApiError,
        },
      },
    },
    async ({ params: { slug }, body: { version, question, answer }, signedIn }, reply) => {
      const found = await findForm(database, slug, version)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const reason = await whyNot(database, found, signedIn?.id)
      if (reason) return reply.code(refusals[reason]).send({ error: reason })
      // Until it is sent, only who practises can know which one is right.
      if (!scoreIn(found)?.practice) return reply.code(409).send({ error: 'conditions_changed' })
      return tryAnswer(found.form, question, answer) ?? reply.code(422).send({ error: 'invalid_answers' })
    },
  )

  app.post(
    '/api/forms/:slug/submissions',
    {
      config: { access: 'respondent' },
      schema: {
        params,
        body: Submission,
        response: {
          200: Receipt,
          201: Receipt,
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
      const { body, signedIn } = request
      const { slug } = request.params
      const wait = limits.network(whoAsks(request)) ?? limits.form(slug, 0)
      if (wait !== undefined) {
        reply.code(429).header('retry-after', wait)
        return { error: 'too_many_requests' }
      }
      const result = await submit(database, slug, body, { personId: signedIn?.id, sendsEmail, timeZone })
      if ('refused' in result) {
        reply.code(refusals[result.refused])
        return { error: result.refused }
      }
      if (result.isNew) limits.form(slug)
      const next = await offerNext(database, body.key)
      reply.code(result.isNew ? 201 : 200)
      return {
        ...result.receipt,
        submittedAt: result.receipt.submittedAt.toISOString(),
        ...(next.length > 0 && { next }),
      }
    },
  )
  done()
}

/** What is said of its score before sending it. With a time limit it is not to practise. */
const scoreIn = ({ form, told, isToldLater, isPractice, timeLimit }: FormVersion) =>
  offeredScore(form, told, { isToldLater, isPractice: isPractice && timeLimit === null })

const minutesUntil = (date: Date | null) =>
  date ? Math.max(Math.floor((date.getTime() - Date.now()) / 60_000), 0) : Infinity

/**
 * What is said of a form without its questions. Of a closed one, what it was for can be of another time. Of one that has been
 * stopped, all the rest can be a part of the trick.
 */
export function outlineOf(form: Form, reason?: RefusedForm['reason']) {
  const { language, title, responsible, contact, description, format, audience, look, translations } = form
  const { purpose, retention } = form
  if (reason === 'suspended' || reason === 'closed_by_institution')
    return asOffered({ language, title, ...(translations && { translations }) })
  // In the other languages, only what is here.
  return asOffered({
    language,
    title,
    ...(look && { look }),
    ...(responsible && { responsible }),
    ...(contact && { contact }),
    ...(reason !== 'closed' && {
      ...(description && { description }),
      ...(format && { format }),
      ...(audience && { audience }),
      ...(purpose && { purpose }),
      ...(retention && { retention }),
    }),
    ...(translations && { translations }),
  })
}
