import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, FormList, PublishedForm, Receipt, RefusedForm, Submission } from '@kforms/api'
import type { Form } from '@kforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { mayAnswer } from '../allowlist.ts'
import { findForm, type FormVersion, listForms } from '../forms.ts'
import { termOf } from './term.ts'
import { type Limit, networkOf } from '../limits.ts'
import type { Person } from '../sessions.ts'
import { lastOwn } from '../own-submissions.ts'
import { hasAnswered, submit } from '../submissions.ts'

export interface SubmissionLimits {
  /** For all that comes from the same network, that can be a whole campus. */
  network: Limit
  /** For all that arrives to the same form, wherever it comes from. */
  form: Limit
}

interface Options {
  database: Database
  limits: SubmissionLimits
  sendsEmail: boolean
}

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })
const params = Type.Object({ slug: Type.String() })
const refusals = {
  not_signed_in: 401,
  not_allowed: 403,
  not_found: 404,
  key_already_used: 409,
  already_answered: 409,
  conditions_changed: 409,
  closed: 410,
  invalid_answers: 422,
} as const

export const formRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, limits, sendsEmail },
  done,
) => {
  app.get(
    '/api/forms',
    { config: { access: 'respondent' }, schema: { response: { 200: FormList } } },
    async ({ signedIn }) => ({
      forms: (await listForms(database, signedIn?.id)).toSorted((a, b) => alphabet.compare(a.title, b.title)),
    }),
  )

  /** Nothing if who asks can answer it. */
  const whyNot = async (
    { formId, state, needsAccount }: FormVersion,
    person?: Person,
  ): Promise<RefusedForm['reason'] | undefined> => {
    if (state !== 'open') return state === 'closed' ? 'closed' : 'not_open_yet'
    if (!needsAccount) return undefined
    if (!person) return 'not_signed_in'
    if (await hasAnswered(database, formId, person.id)) return 'already_answered'
    return (await mayAnswer(database, formId, person.id)) ? undefined : 'not_allowed'
  }

  app.get(
    '/api/forms/:slug',
    {
      config: { access: 'respondent' },
      schema: { params, response: { 200: Type.Union([PublishedForm, RefusedForm]), 404: ApiError } },
    },
    async ({ params: { slug: asked }, signedIn }, reply) => {
      const found = await findForm(database, asked)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const { slug, version, form, needsAccount, isAnonymous, isOnce, closedMessage: message } = found
      const reason = await whyNot(found, signedIn)
      const own =
        reason === 'already_answered' ? await lastOwn(database, signedIn!.id, found.formId) : undefined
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
          ...(reason === 'not_allowed' && { account: signedIn!.email }),
          ...(reason === 'not_open_yet' && termOf(found)),
          ...(reason === 'closed' && message !== null && { message }),
          ...outlineOf(form, reason),
        })
      const respondent = needsAccount && signedIn && { ...signedIn, isAnonymous, isOnce }
      const { closesAt } = termOf(found)
      return reply.send({
        slug,
        version,
        form,
        ...(closesAt && { closesAt }),
        ...(respondent && { respondent }),
      })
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
    async ({ params: { slug }, body, ip, signedIn }, reply) => {
      const wait = limits.network(networkOf(ip)) ?? limits.form(slug)
      if (wait !== undefined) {
        reply.code(429).header('retry-after', wait)
        return { error: 'too_many_requests' }
      }
      const result = await submit(database, slug, body, { personId: signedIn?.id, sendsEmail })
      if ('refused' in result) {
        reply.code(refusals[result.refused])
        return { error: result.refused }
      }
      reply.code(result.isNew ? 201 : 200)
      return { ...result.receipt, submittedAt: result.receipt.submittedAt.toISOString() }
    },
  )
  done()
}

/** What is said of a form without its questions. Of a closed one, what it was for can be of another time. */
function outlineOf(form: Form, reason: RefusedForm['reason']) {
  const { language, title, responsible, contact, description, audience } = form
  return {
    language,
    title,
    ...(responsible && { responsible }),
    ...(contact && { contact }),
    ...(reason !== 'closed' && { ...(description && { description }), ...(audience && { audience }) }),
  }
}
