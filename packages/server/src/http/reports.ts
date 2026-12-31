import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  Decision,
  FormToReview,
  NewReport,
  type ReportedForm as ReportedFormOut,
  ReportedFormList,
} from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { type Limit, networkOf } from '../limits.ts'
import { personOf } from './access.ts'
import { decide, findToReview, listReported, report, type ReportedForm } from '../reports.ts'

interface Options {
  database: Database
  /** The addresses of who has to know it. Without them, nobody can tell anything. */
  administrators: string[]
  sendsEmail: boolean
  /** For what comes from the same network. */
  limit: Limit
}

const params = Type.Object({ slug: Type.String() })
const refused = { 401: ApiError, 403: ApiError, 404: ApiError }
const refusals = { invalid_request: 400, not_found: 404, more_reports: 409, already_decided: 409 } as const

const toReported = ({ lastToldAt, ...form }: ReportedForm): ReportedFormOut => ({
  ...form,
  lastToldAt: lastToldAt.toISOString(),
})

/** What anybody tells of a form that looks like a trick, and what who runs the installation sees and decides about it. */
export const reportRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, administrators, sendsEmail, limit },
  done,
) => {
  app.post(
    '/api/forms/:slug/reports',
    {
      config: { access: 'public' },
      schema: {
        params,
        body: NewReport,
        response: { 204: Type.Null(), 400: ApiError, 404: ApiError, 429: ApiError },
      },
    },
    async ({ params: { slug }, body, ip }, reply) => {
      if (administrators.length === 0) return reply.code(404).send({ error: 'not_found' })
      const wait = limit(networkOf(ip))
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      const { key, reasons } = body
      const details = body.details?.trim() || null
      const email = body.email?.trim() ? readEmail(body.email) : null
      if (email === undefined || (reasons.includes('other') && !details))
        return reply.code(400).send({ error: 'invalid_request' })
      const tell = sendsEmail ? administrators : []
      const isKept = await report(database, slug, { key, reasons, details, email, tell })
      return isKept ? reply.code(204).send(null) : reply.code(404).send({ error: 'not_found' })
    },
  )

  app.get(
    '/api/reports',
    { config: { access: 'administrator' }, schema: { response: { 200: ReportedFormList, ...refused } } },
    async () => ({ forms: (await listReported(database)).map(toReported) }),
  )

  app.get(
    '/api/reports/:slug',
    { config: { access: 'administrator' }, schema: { params, response: { 200: FormToReview, ...refused } } },
    async ({ params: { slug } }, reply) => {
      const found = await findToReview(database, slug)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const { ownerEmail, createdAt, lastSubmissionAt, lastToldAt, told, actions, writesTo, ...form } = found
      return {
        ...form,
        ...(ownerEmail !== null && { ownerEmail }),
        createdAt: createdAt.toISOString(),
        lastToldAt: lastToldAt.toISOString(),
        ...(lastSubmissionAt && { lastSubmissionAt: lastSubmissionAt.toISOString() }),
        told: told.map(({ reasons, details, email, toldAt }) => ({
          reasons,
          ...(details !== null && { details }),
          ...(email !== null && { email }),
          toldAt: toldAt.toISOString(),
        })),
        actions: actions.map(({ at, message, ...action }) => ({
          ...action,
          at: at.toISOString(),
          ...(message !== null && { message }),
        })),
        writesTo: sendsEmail ? writesTo : [],
      }
    },
  )

  app.put(
    '/api/reports/:slug',
    {
      config: { access: 'administrator' },
      schema: {
        params,
        body: Decision,
        response: { 200: Decision, 400: ApiError, ...refused, 409: ApiError },
      },
    },
    async (request, reply) => {
      const { body } = request
      const message = body.message?.trim() || null
      // Its owner has to know why.
      if (body.status === 'closed' && !message) return reply.code(400).send({ error: 'invalid_request' })
      const outcome = await decide(database, request.params.slug, {
        status: body.status,
        from: body.from,
        seen: body.seen,
        message,
        hidesSubmissions: body.hidesSubmissions ?? false,
        by: personOf(request).id,
        isTold: sendsEmail,
      })
      return outcome === 'done' ? body : reply.code(refusals[outcome]).send({ error: outcome })
    },
  )
  done()
}
