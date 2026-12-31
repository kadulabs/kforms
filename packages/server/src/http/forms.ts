import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, FormList, PublishedForm, Receipt, Submission } from '@kforms/api'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { findForm, listForms } from '../forms.ts'
import { type Limit, networkOf } from '../limits.ts'
import { submit } from '../submissions.ts'

export interface SubmissionLimits {
  /** For all that comes from the same network, that can be a whole campus. */
  network: Limit
  /** For all that arrives to the same form, wherever it comes from. */
  form: Limit
}

interface Options {
  database: Database
  limits: SubmissionLimits
}

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })
const access = 'public' as const
const params = Type.Object({ slug: Type.String() })
const refusals = { not_found: 404, invalid_answers: 422, key_already_used: 409 } as const

export const formRoutes: FastifyPluginCallbackTypebox<Options> = (app, { database, limits }, done) => {
  app.get('/api/forms', { config: { access }, schema: { response: { 200: FormList } } }, async () => ({
    forms: (await listForms(database)).toSorted((a, b) => alphabet.compare(a.title, b.title)),
  }))

  app.get(
    '/api/forms/:slug',
    { config: { access }, schema: { params, response: { 200: PublishedForm, 404: ApiError } } },
    async ({ params: { slug } }, reply) => {
      const found = await findForm(database, slug)
      if (found) return { slug: found.slug, version: found.version, form: found.form }
      reply.code(404)
      return { error: 'not_found' }
    },
  )

  app.post(
    '/api/forms/:slug/submissions',
    {
      config: { access },
      schema: {
        params,
        body: Submission,
        response: { 200: Receipt, 201: Receipt, 404: ApiError, 409: ApiError, 422: ApiError, 429: ApiError },
      },
    },
    async ({ params: { slug }, body, ip }, reply) => {
      const wait = limits.network(networkOf(ip)) ?? limits.form(slug)
      if (wait !== undefined) {
        reply.code(429).header('retry-after', wait)
        return { error: 'too_many_requests' }
      }
      const result = await submit(database, slug, body)
      if ('refused' in result) {
        reply.code(refusals[result.refused])
        return { error: result.refused }
      }
      const { number, submittedAt } = result.receipt
      reply.code(result.isNew ? 201 : 200)
      return { number, submittedAt: submittedAt.toISOString() }
    },
  )
  done()
}
