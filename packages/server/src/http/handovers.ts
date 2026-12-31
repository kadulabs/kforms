import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  HandedOver,
  type Handover,
  HandoverChoices,
  NewHandover,
  OpenedHandover,
} from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import {
  acceptHandover,
  askToTake,
  cancelHandover,
  declineHandover,
  findChoices,
  type Offered,
  openHandover,
} from '../handovers.ts'
import { formOf, personOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const Done = Type.Object({})
const refusals = { is_theirs: 409, unknown_group: 422, too_many: 429 } as const
const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

interface Options {
  database: Database
  sendsEmail: boolean
  timeZone: string
}

export const toHandover = ({ slug, title, by, group, until }: Offered): Handover => ({
  slug,
  title,
  by,
  ...(group !== null && { group }),
  until: until.toISOString(),
})

/** To hand over a form, and to accept the one that somebody else hands over. */
export const handoverRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, sendsEmail, timeZone },
  done,
) => {
  const refused = { 401: ApiError, 403: ApiError }

  app.get(
    '/api/manage/forms/:slug/handover',
    { config: { access: 'owner' }, schema: { params, response: { 200: HandoverChoices, ...refused } } },
    async (request) => {
      const { groups, contact } = await findChoices(database, formOf(request), personOf(request).id)
      return {
        groups: groups.toSorted((one, other) => alphabet.compare(one.name, other.name)),
        ...(contact?.trim() && { contact: contact.trim() }),
      }
    },
  )

  app.put(
    '/api/manage/forms/:slug/handover',
    {
      config: { access: 'owner', needsRelease: true },
      schema: {
        params,
        body: NewHandover,
        response: { 200: HandedOver, 400: ApiError, 409: ApiError, 422: ApiError, 429: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { email: written, group: asked, roleAfter } = request.body
      const group = asked?.trim()
      const email = written === undefined ? undefined : readEmail(written)
      if (written === undefined ? !group : !email)
        return reply.code(422).send({ error: written === undefined ? 'not_a_group' : 'not_an_email' })
      const outcome = await askToTake(database, formOf(request), {
        to: email ? { email } : { group: group! },
        roleAfter,
        by: personOf(request).id,
        isTold: sendsEmail,
        timeZone,
      })
      if (outcome !== 'asked' && outcome !== 'done')
        return reply.code(refusals[outcome]).send({ error: outcome })
      return reply.send({ isDone: outcome === 'done' })
    },
  )

  app.delete(
    '/api/manage/forms/:slug/handover',
    { config: { access: 'owner' }, schema: { params, response: { 200: Done, ...refused } } },
    async (request) => {
      await cancelHandover(database, formOf(request))
      return {}
    },
  )

  // Who is asked may not see the form yet: it is found by what somebody offers it, and not by what it can do with it.
  app.get(
    '/api/handovers/:slug',
    {
      config: { access: 'signed-in' },
      schema: { params, response: { 200: OpenedHandover, 404: ApiError, ...refused } },
    },
    async (request, reply) => {
      const found = await openHandover(database, request.params.slug, personOf(request).id)
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const { byEmail, roleAfter, from, state, submissions, lastSubmissionAt, people, groups, contact } =
        found
      return reply.send({
        ...toHandover(found),
        ...(byEmail !== null && { byEmail }),
        ...(roleAfter !== null && { roleAfter }),
        ...(from !== null && { from }),
        state,
        submissions,
        ...(lastSubmissionAt && { lastSubmissionAt: lastSubmissionAt.toISOString() }),
        people,
        groups,
        ...(contact?.trim() && { contact: contact.trim() }),
      })
    },
  )

  const answers = { accept: acceptHandover, decline: declineHandover }
  for (const [name, answer] of Object.entries(answers))
    app.post(
      `/api/handovers/:slug/${name}`,
      {
        config: { access: 'signed-in' },
        schema: { params, response: { 200: Done, 404: ApiError, ...refused } },
      },
      async (request, reply) => {
        const isDone = await answer(database, request.params.slug, personOf(request).id, sendsEmail)
        return isDone ? reply.send({}) : reply.code(404).send({ error: 'not_found' })
      },
    )
  done()
}
