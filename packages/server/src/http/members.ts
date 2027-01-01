import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import {
  ApiError,
  type AskedHandover,
  Everyone,
  GivenRole,
  Joined,
  type Member,
  MemberList,
  MemberSettings,
  NewMember,
  Remaining,
} from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { type Asked, findAsked } from '../handovers.ts'
import { chooseNotice } from '../notices.ts'
import {
  cancelMemberLink,
  changeRole,
  createMemberLink,
  groupsToAdd,
  howOpen,
  join,
  listMembers,
  share,
  shareWithEveryone,
  shareWithGroup,
  stopSharing,
} from '../sharing.ts'
import { isPartOf, readQuestions } from '../parts.ts'
import { formOf, personOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const memberParams = Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) })
const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

const toAsked = ({ to, isGroup, askedBy, by, until, ended }: Asked, personId: string): AskedHandover => ({
  to,
  isGroup,
  ...(askedBy !== personId && { by }),
  until: until.toISOString(),
  ...(ended && { ended }),
})

const isOwner = ({ membership }: FastifyRequest) => membership?.role === 'owner'

/** Who can enter in a form. Whoever can see it knows who else can, and only its owner decides it. */
export const memberRoutes: FastifyPluginCallbackTypebox<{ database: Database; sendsEmail: boolean }> = (
  app,
  { database, sendsEmail },
  done,
) => {
  /** What is wrong with what is going to be given, if something is. */
  const isWrong = async (
    request: FastifyRequest,
    { role, part }: Pick<MemberSettings, 'role' | 'part'>,
  ): Promise<boolean> =>
    role === 'partial'
      ? !part || !isPartOf(await readQuestions(database, formOf(request)), part)
      : part !== undefined
  const membersOf = async (request: FastifyRequest): Promise<MemberList> => {
    const formId = formOf(request)
    const [members, questions, groups, { everyone, link }, handover] = await Promise.all([
      listMembers(database, formId, personOf(request).id),
      readQuestions(database, formId),
      isOwner(request) ? groupsToAdd(database, formId) : [],
      howOpen(database, formId),
      isOwner(request) ? findAsked(database, formId) : undefined,
    ])
    return {
      members: members.map(({ name, email, people, part, isByLink, isNotified, ...member }): Member => ({
        ...member,
        ...(part && { part }),
        ...(name !== null && { name }),
        ...(email !== null && { email }),
        ...(people !== null && { people }),
        ...(isByLink && { isByLink }),
        ...(sendsEmail && isNotified !== null && (isOwner(request) || member.isYou) && { isNotified }),
      })),
      questions,
      groups: groups.toSorted(alphabet.compare),
      ...(everyone && { everyone }),
      ...(isOwner(request) && link && { link }),
      ...(handover && { handover: toAsked(handover, personOf(request).id) }),
    }
  }

  app.get(
    '/api/manage/forms/:slug/members',
    { config: { access: 'partial' }, schema: { params, response: { 200: MemberList, ...refused } } },
    membersOf,
  )

  app.post(
    '/api/manage/forms/:slug/members',
    {
      config: { access: 'owner' },
      schema: {
        params,
        body: NewMember,
        response: { 200: MemberList, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { email: written, group: asked, role, part } = request.body
      const group = asked?.trim()
      const email = written === undefined ? undefined : readEmail(written)
      if (written === undefined ? !group : !email)
        return reply.code(422).send({ error: written === undefined ? 'not_a_group' : 'not_an_email' })
      if (await isWrong(request, request.body)) return reply.code(422).send({ error: 'invalid_part' })
      if (email) {
        const access = { role, part, by: personOf(request).id, isTold: sendsEmail }
        if (!(await share(database, formOf(request), email, access)))
          return reply.code(409).send({ error: 'too_many' })
      } else await shareWithGroup(database, formOf(request), group!, { role, part })
      return reply.send(await membersOf(request))
    },
  )

  app.patch(
    '/api/manage/forms/:slug/members/:id',
    {
      config: { access: 'partial' },
      schema: {
        params: memberParams,
        body: MemberSettings,
        response: { 200: MemberList, 409: ApiError, 422: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const { role, part, isNotified } = request.body
      // Who is not its owner only decides whether it receives an email itself.
      if (!isOwner(request) && (role !== undefined || id !== personOf(request).id))
        return reply.code(403).send({ error: 'not_yours' })
      if (await isWrong(request, request.body)) return reply.code(422).send({ error: 'invalid_part' })
      if (role) await changeRole(database, formOf(request), id, { role, part })
      if (
        isNotified !== undefined &&
        (!sendsEmail || !(await chooseNotice(database, formOf(request), id, isNotified)))
      )
        return reply.code(409).send({ error: 'cannot_be_notified' })
      return reply.send(await membersOf(request))
    },
  )

  app.delete(
    '/api/manage/forms/:slug/members/:id',
    {
      config: { access: 'owner' },
      schema: { params: memberParams, response: { 200: Remaining, ...refused } },
    },
    (request) => stopSharing(database, formOf(request), request.params.id),
  )

  // Anybody can leave, also who is not in the list because it is open to everybody.
  app.delete(
    '/api/manage/forms/:slug/members/me',
    { config: { access: 'partial' }, schema: { params, response: { 200: Remaining, ...refused } } },
    (request) => stopSharing(database, formOf(request), personOf(request).id),
  )

  const forOwner = {
    config: { access: 'owner' },
    schema: { params, response: { 200: MemberList, ...refused } },
  } as const
  app.put(
    '/api/manage/forms/:slug/everyone',
    { ...forOwner, schema: { ...forOwner.schema, body: Everyone } },
    async (request) => {
      await shareWithEveryone(database, formOf(request), request.body.role)
      return membersOf(request)
    },
  )

  app.put(
    '/api/manage/forms/:slug/member-link',
    { ...forOwner, schema: { ...forOwner.schema, body: Type.Object({ role: GivenRole }) } },
    async (request) => {
      await createMemberLink(database, formOf(request), request.body.role)
      return membersOf(request)
    },
  )

  app.delete('/api/manage/forms/:slug/member-link', forOwner, async (request) => {
    await cancelMemberLink(database, formOf(request))
    return membersOf(request)
  })

  app.post(
    '/api/join/:code',
    {
      config: { access: 'signed-in' },
      schema: {
        params: Type.Object({ code: Type.String() }),
        response: { 200: Joined, 401: ApiError, 403: ApiError, 404: ApiError },
      },
    },
    async (request, reply) => {
      const joined = await join(database, request.params.code, personOf(request).id)
      return joined ? reply.send(joined) : reply.code(404).send({ error: 'not_found' })
    },
  )
  done()
}
