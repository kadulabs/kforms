import type { FastifyPluginCallbackTypebox } from '@fastify/type-provider-typebox'
import { ApiError, type Member, MemberList, MemberSettings, NewMember, Remaining } from '@kforms/api'
import { readEmail } from '@kforms/core'
import type { FastifyRequest } from 'fastify'
import { Type } from 'typebox'
import type { Database } from '../database.ts'
import { chooseNotice } from '../notices.ts'
import { changeRole, groupsToAdd, listMembers, share, shareWithGroup, stopSharing } from '../sharing.ts'
import { formOf, personOf } from './access.ts'

const params = Type.Object({ slug: Type.String() })
const memberParams = Type.Object({ slug: Type.String(), id: Type.String({ format: 'uuid' }) })
const refused = { 400: ApiError, 401: ApiError, 403: ApiError }
const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

const isOwner = ({ membership }: FastifyRequest) => membership?.role === 'owner'

/** Who can enter in a form. Whoever can see it knows who else can, and only its owner decides it. */
export const memberRoutes: FastifyPluginCallbackTypebox<{ database: Database; sendsEmail: boolean }> = (
  app,
  { database, sendsEmail },
  done,
) => {
  const membersOf = async (request: FastifyRequest): Promise<MemberList> => {
    const formId = formOf(request)
    const [members, groups] = await Promise.all([
      listMembers(database, formId, personOf(request).id),
      isOwner(request) ? groupsToAdd(database, formId) : [],
    ])
    return {
      members: members.map(({ name, email, people, isNotified, ...member }): Member => ({
        ...member,
        ...(name !== null && { name }),
        ...(email !== null && { email }),
        ...(people !== null && { people }),
        ...(sendsEmail && isNotified !== null && (isOwner(request) || member.isYou) && { isNotified }),
      })),
      groups: groups.toSorted(alphabet.compare),
    }
  }

  app.get(
    '/api/manage/forms/:slug/members',
    { config: { access: 'viewer' }, schema: { params, response: { 200: MemberList, ...refused } } },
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
      const { email: written, group: asked, role } = request.body
      const group = asked?.trim()
      const email = written === undefined ? undefined : readEmail(written)
      if (written === undefined ? !group : !email)
        return reply.code(422).send({ error: written === undefined ? 'not_a_group' : 'not_an_email' })
      if (email) {
        const access = { role, by: personOf(request).id, isTold: sendsEmail }
        if (!(await share(database, formOf(request), email, access)))
          return reply.code(409).send({ error: 'too_many' })
      } else await shareWithGroup(database, formOf(request), group!, role)
      return reply.send(await membersOf(request))
    },
  )

  app.patch(
    '/api/manage/forms/:slug/members/:id',
    {
      config: { access: 'viewer' },
      schema: {
        params: memberParams,
        body: MemberSettings,
        response: { 200: MemberList, 409: ApiError, ...refused },
      },
    },
    async (request, reply) => {
      const { id } = request.params
      const { role, isNotified } = request.body
      // Who is not its owner only decides whether it receives an email itself.
      if (!isOwner(request) && (role !== undefined || id !== personOf(request).id))
        return reply.code(403).send({ error: 'not_yours' })
      if (role) await changeRole(database, formOf(request), id, role)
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
      config: { access: 'viewer' },
      schema: { params: memberParams, response: { 200: Remaining, ...refused } },
    },
    async (request, reply) => {
      const { id } = request.params
      // Anybody can leave.
      if (!isOwner(request) && id !== personOf(request).id)
        return reply.code(403).send({ error: 'not_yours' })
      return reply.send({ groups: await stopSharing(database, formOf(request), id) })
    },
  )
  done()
}
