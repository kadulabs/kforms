import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  EmailCheck,
  EmailsToCheck,
  Invitation,
  InvitationTable,
  InviteeQuery,
  Mailing,
  MailingProposal,
  NewInvitations,
  SentTrial,
  TrialMailing,
} from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import { listAllowed } from '../allowlist.ts'
import type { Database } from '../database.ts'
import { type Email, reasonOf } from '../email.ts'
import { findForm, type FormVersion } from '../forms.ts'
import { invitationOf, proposalOf, senderOf } from '../invitation-email.ts'
import {
  checkEmails,
  findInvitee,
  invite,
  leftToday,
  optOut,
  readInvitations,
  remind,
  removeInvitee,
  restoreInvitee,
  sendAgain,
} from '../invitees.ts'
import { createLimit } from '../limits.ts'
import { addressesOf } from '../mailings.ts'
import { verifiedEmail } from '../people.ts'
import { formOf, personOf } from './access.ts'
import { outlineOf } from './forms.ts'
import { termOf } from './term.ts'

interface Options {
  database: Database
  /** Without it, nobody can be invited. */
  email: Email | undefined
  institution: string
  color: string | undefined
  publicUrl: string
  timeZone: string
  /** How many people somebody can invite in a day. */
  most: number
}

const params = Type.Object({ slug: Type.String() })
const inviteeParams = Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) })
const refused = { 401: ApiError, 403: ApiError }
const table = { 200: InvitationTable, 400: ApiError, 409: ApiError, ...refused }
const pageSize = 50
const ReminderQuery = Type.Object({ reminder: Type.Optional(Type.Boolean()) })
/** As the ones of the links, to see how it is. */
const codeOfExample = '8KQ4-TM2P-XW3D'

/** Who can change a form invites people to answer it, by email, and reminds the ones that have not. */
export const invitationRoutes: FastifyPluginCallbackTypebox<Options> = (
  app,
  { database, email, most, ...installation },
  done,
) => {
  const { institution, publicUrl } = installation
  /** For each person, in ten minutes: they arrive to its own mailbox. */
  const trials = createLimit(20, 600)
  const address = '/api/manage/forms/:slug/invitations'
  const access = { access: 'editor' } as const

  /** What is published, that is what they are invited to. Nothing if nobody can answer it any more, or yet. */
  const openForm = async ({ slug }: { slug: string }): Promise<FormVersion | undefined> => {
    const form = await findForm(database, slug)
    return form?.state === 'open' || form?.state === 'scheduled' ? form : undefined
  }

  const tableOf = async (
    request: FastifyRequest,
    { state, search, page = 1 }: InviteeQuery = {},
  ): Promise<InvitationTable> => {
    const read = (from: number) =>
      readInvitations(database, formOf(request), { state, search, from, size: pageSize })
    const asked = await read((page - 1) * pageSize)
    // The page that somebody had open may no longer be there.
    const isPast = page > 1 && asked.invitees.length === 0
    const { answered, states, sending, toRemind, invitees, ...found } = isPast ? await read(0) : asked
    return {
      ...found,
      ...(answered !== null && { answered }),
      states,
      ...(sending && {
        sending: {
          isReminder: sending.isReminder,
          ...(sending.sent !== null && { sent: sending.sent }),
          ...(sending.total !== null && { total: sending.total }),
        },
      }),
      canRemind: Boolean(toRemind),
      ...(typeof toRemind === 'number' && { toRemind }),
      invitees: invitees.map(({ failure, invitedAt, remindedAt, ...invitee }) => ({
        ...invitee,
        ...(failure && { failure }),
        ...(invitedAt && { invitedAt: invitedAt.toISOString() }),
        ...(remindedAt && { remindedAt: remindedAt.toISOString() }),
      })),
      page: isPast ? 1 : page,
      pageSize,
    }
  }

  app.get(
    address,
    { config: access, schema: { params, querystring: InviteeQuery, response: table } },
    (request) => tableOf(request, request.query),
  )

  app.post(
    address,
    {
      config: access,
      schema: { params, body: NewInvitations, response: { ...table, 422: ApiError } },
    },
    async (request, reply) => {
      const { emails, ...mailing } = request.body
      const read = emails.map(readEmail)
      if (read.includes(undefined)) return reply.code(422).send({ error: 'not_an_email' })
      if (!email) return reply.code(409).send({ error: 'no_email' })
      if (!(await openForm(request.params))) return reply.code(409).send({ error: 'not_open' })
      const problem = await invite(database, formOf(request), {
        ...mailing,
        emails: read as string[],
        by: personOf(request).id,
        most,
      })
      if (problem) return reply.code(409).send({ error: problem })
      return reply.send(await tableOf(request))
    },
  )

  app.post(
    `${address}/check`,
    {
      config: access,
      schema: { params, body: EmailsToCheck, response: { 200: EmailCheck, 400: ApiError, ...refused } },
    },
    (request) => checkEmails(database, formOf(request), request.body.emails),
  )

  app.get(
    `${address}/proposal`,
    {
      config: access,
      schema: {
        params,
        querystring: ReminderQuery,
        response: { 200: MailingProposal, 400: ApiError, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const found = await openForm(request.params)
      if (!found) return reply.code(409).send({ error: 'not_open' })
      const { form, needsAccount, isLimited } = found
      const { name } = personOf(request)
      const list = needsAccount && isLimited ? await listAllowed(database, formOf(request)) : []
      const allowed = list.flatMap((each) => (each.email === null ? [] : [each.email])).toSorted()
      return reply.send({
        from: senderOf(form, name, institution),
        ...proposalOf(form, name, Boolean(request.query.reminder)),
        allowed,
        groups: list.length - allowed.length,
        left: await leftToday(database, personOf(request).id, most),
      })
    },
  )

  /** With the links that are said, that are of nobody. */
  const compose = async (
    request: FastifyRequest,
    { form, isAnonymous: hides, needsAccount, opensAt, closesAt }: FormVersion,
    { isReminder, subject, message }: TrialMailing,
    links: { address: string; noMore?: { page: string; oneClick: string } },
  ) => {
    const { id, name } = personOf(request)
    return invitationOf(
      {
        form,
        isReminder,
        isAnonymous: needsAccount && hides,
        subject,
        message,
        owner: name,
        ownerEmail: await verifiedEmail(database, id),
        opensAt,
        closesAt,
        ...links,
      },
      installation,
    )
  }

  // It is the same one that is sent, in a frame of the page where it is written.
  app.get(
    `${address}/email`,
    { config: access, schema: { params, querystring: ReminderQuery } },
    async (request, reply) => {
      const found = await openForm(request.params)
      if (!found) return reply.code(409).send({ error: 'not_open' } satisfies ApiError)
      const isReminder = Boolean(request.query.reminder)
      const proposal = proposalOf(found.form, personOf(request).name, isReminder)
      const links = addressesOf(publicUrl, found.slug, codeOfExample)
      const { html } = await compose(request, found, { isReminder, ...proposal }, links)
      return reply
        .header(
          'content-security-policy',
          "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'self'",
        )
        .type('text/html; charset=utf-8')
        .send(html)
    },
  )

  app.post(
    `${address}/trial`,
    {
      config: access,
      schema: {
        params,
        body: TrialMailing,
        response: { 200: SentTrial, 400: ApiError, 409: ApiError, 429: ApiError, 502: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { id } = personOf(request)
      const [found, to] = await Promise.all([openForm(request.params), verifiedEmail(database, id)])
      if (!found) return reply.code(409).send({ error: 'not_open' })
      if (!email || !to) return reply.code(409).send({ error: 'no_email' })
      const wait = trials(id)
      if (wait !== undefined)
        return reply.code(429).header('retry-after', wait).send({ error: 'too_many_requests' })
      // It is not of who has been invited: what is sent there would be one more submission.
      const links = { address: `${publicUrl}/manage/${found.slug}/preview` }
      const message = await compose(request, found, request.body, links)
      try {
        await email.send({ to, ...message })
      } catch (error) {
        request.log.error({ reason: reasonOf(error) }, 'A trial of an invitation could not be sent')
        return reply.code(502).send({ error: 'not_sent' })
      }
      return reply.send({ to })
    },
  )

  app.post(
    `${address}/reminders`,
    { config: access, schema: { params, body: Mailing, response: table } },
    async (request, reply) => {
      if (!email) return reply.code(409).send({ error: 'no_email' })
      if (!(await openForm(request.params))) return reply.code(409).send({ error: 'not_open' })
      const problem = await remind(database, formOf(request), { ...request.body, by: personOf(request).id })
      if (problem) return reply.code(409).send({ error: problem })
      return reply.send(await tableOf(request))
    },
  )

  // What is done with one of them. The page asks again for what it was seeing.
  const withInvitee = { config: access, schema: { params: inviteeParams, response: { ...table } } } as const
  app.post(`${address}/:id/again`, withInvitee, async (request) => {
    await sendAgain(database, formOf(request), request.params.id)
    return tableOf(request)
  })
  app.delete(`${address}/:id`, withInvitee, async (request) => {
    await removeInvitee(database, formOf(request), request.params.id)
    return tableOf(request)
  })
  app.post(`${address}/:id/restore`, withInvitee, async (request) => {
    await restoreInvitee(database, formOf(request), request.params.id)
    return tableOf(request)
  })
  done()
}

/** For who has been invited. Who has what its link says does not need anything else. */
export const inviteeRoutes: FastifyPluginCallbackTypebox<{ database: Database }> = (
  app,
  { database },
  done,
) => {
  // The programs of email send one that says nothing (RFC 8058).
  app.removeAllContentTypeParsers()
  app.addContentTypeParser('*', { parseAs: 'string', bodyLimit: 10_000 }, (_request, _content, parsed) =>
    parsed(null),
  )
  const codeParams = Type.Object({ code: Type.String({ maxLength: 20 }) })

  app.get(
    '/api/invitations/:code',
    {
      config: { access: 'public' },
      schema: { params: codeParams, response: { 200: Invitation, 404: ApiError } },
    },
    async ({ params: { code } }, reply) => {
      const invitee = await findInvitee(database, code)
      const found = invitee && (await findForm(database, invitee.slug))
      if (!found) return reply.code(404).send({ error: 'not_found' })
      const { closesAt } = termOf(found)
      return reply.send({
        slug: found.slug,
        hasOptedOut: invitee.hasOptedOut,
        isClosed: found.state === 'closed',
        ...(closesAt && { closesAt }),
        ...outlineOf(found.form),
      })
    },
  )

  for (const [method, hasOptedOut] of [
    ['POST', true],
    ['DELETE', false],
  ] as const)
    app.route({
      method,
      url: '/api/invitations/:code/opt-out',
      config: { access: 'public' },
      schema: { params: codeParams, response: { 204: Type.Null(), 404: ApiError } },
      handler: async ({ params: { code } }, reply) => {
        if (!(await optOut(database, code, hasOptedOut))) return reply.code(404).send({ error: 'not_found' })
        return reply.code(204).send(null)
      },
    })
  done()
}
