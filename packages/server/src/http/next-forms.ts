import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, mostNextForms, NextFormChoice, NextFormDraft, NextFormList } from '@kaduforms/api'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { findMembership } from '../forms.ts'
import { chooseNext, findNext, listNext, readNext, stopOffering } from '../next-forms.ts'
import { formOf, personOf } from './access.ts'

const config = { access: 'editor' } as const
const refused = { 401: ApiError, 403: ApiError }
const params = Type.Object({ slug: Type.String() })
const ofNext = Type.Object({ ...params.properties, next: Type.String() })

/** The forms that are offered to who has sent another one. */
export const nextFormRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  done,
) => {
  /** One that who asks can see, or that somebody who changes this form has already chosen. */
  const nextOf = async (request: FastifyRequest, slug: string) => {
    const seen = await findMembership(database, slug, personOf(request).id)
    const nextId = seen?.formId ?? (await findNext(database, formOf(request), slug))
    return { nextId, isSeen: seen !== undefined }
  }

  app.get(
    '/api/manage/forms/:slug/next',
    { config, schema: { params, response: { 200: NextFormList, ...refused } } },
    async (request) => ({ next: await listNext(database, formOf(request)) }),
  )

  app.get(
    '/api/manage/forms/:slug/next/:next',
    { config, schema: { params: ofNext, response: { 200: NextFormDraft, 404: ApiError, ...refused } } },
    async (request, reply) => {
      const formId = formOf(request)
      const { nextId, isSeen } = await nextOf(request, request.params.next)
      const found =
        nextId && nextId !== formId ? await readNext(database, { formId, nextId }, isSeen) : undefined
      return found ? reply.send(found) : reply.code(404).send({ error: 'not_found' })
    },
  )

  app.put(
    '/api/manage/forms/:slug/next/:next',
    {
      config,
      schema: {
        params: ofNext,
        body: NextFormChoice,
        response: { 200: NextFormList, 400: ApiError, 404: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const formId = formOf(request)
      const { nextId } = await nextOf(request, request.params.next)
      if (!nextId || nextId === formId) return reply.code(404).send({ error: 'not_found' })
      if (!(await chooseNext(database, { formId, nextId }, request.body, mostNextForms)))
        return reply.code(409).send({ error: 'too_many' })
      return reply.send({ next: await listNext(database, formId) })
    },
  )

  app.delete(
    '/api/manage/forms/:slug/next/:next',
    { config, schema: { params: ofNext, response: { 200: NextFormList, ...refused } } },
    async (request) => {
      const formId = formOf(request)
      const nextId = await findNext(database, formId, request.params.next)
      if (nextId) await stopOffering(database, { formId, nextId })
      return { next: await listNext(database, formId) }
    },
  )
  done()
}
