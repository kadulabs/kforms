import { Type, type Static } from 'typebox'
import { AskedHandover } from './handover.ts'

/**
 * What somebody can do with a form, from less to more: see only what its submissions say together, see some of them, see all of
 * them, change it, or everything.
 */
export const Role = Type.Enum(['summary', 'partial', 'viewer', 'editor', 'owner'])
export type Role = Static<typeof Role>
export const canEdit = (role: Role): boolean => role === 'editor' || role === 'owner'
/** All the submissions, or at least some of them, one by one. */
export const seesSubmissions = (role: Role): boolean => role !== 'summary'

/** The ones that can be given. */
export const GivenRole = Type.Enum(['viewer', 'editor'])
export type GivenRole = Static<typeof GivenRole>

/** And to somebody in particular. */
export const MemberRole = Type.Enum(['summary', 'partial', 'viewer', 'editor'])
export type MemberRole = Static<typeof MemberRole>

/** Of who only sees some of the submissions, which ones: the ones with any of these answers to a question. */
export const Part = Type.Object(
  {
    question: Type.String(),
    options: Type.Array(Type.String(), { minItems: 1, maxItems: 1000 }),
  },
  { additionalProperties: false },
)
export type Part = Static<typeof Part>

/** Somebody that can enter in a form, or a group of the identity service. */
export const Member = Type.Object({
  id: Type.String(),
  name: Type.Optional(Type.String({ description: 'Nothing if it has not entered yet' })),
  email: Type.Optional(Type.String({ description: 'Nothing if it is a group' })),
  people: Type.Optional(Type.Integer({ description: 'Of a group, how many of its people have entered' })),
  role: Role,
  part: Type.Optional(Part),
  isByLink: Type.Optional(Type.Boolean({ description: 'It is in the list because it opened the link' })),
  isYou: Type.Boolean({ description: 'It is who asks, or a group in which it is' }),
  isNotified: Type.Optional(
    Type.Boolean({
      description:
        'Whether it receives an email with each submission. Nothing if it cannot (it has not entered, nobody has checked its address, or no email is sent here) or if who asks cannot change it',
    }),
  ),
})
export type Member = Static<typeof Member>

/** Whoever opens it stays in the list. */
export const MemberLink = Type.Object({ code: Type.String(), role: GivenRole })
export type MemberLink = Static<typeof MemberLink>

export const MemberList = Type.Object({
  members: Type.Array(Member),
  groups: Type.Array(Type.String(), {
    description: 'The ones that are known and are not in the list. Only for the owner',
  }),
  everyone: Type.Optional(
    Type.Enum(['viewer', 'editor'], {
      description: 'What whoever signs in can do, also if it is not in the list',
    }),
  ),
  link: Type.Optional(MemberLink),
  questions: Type.Array(
    Type.Object({
      id: Type.String(),
      label: Type.String(),
      options: Type.Array(Type.Object({ id: Type.String(), label: Type.String() })),
    }),
    { description: 'The ones with which it can be said which submissions somebody sees' },
  ),
  handover: Type.Optional(AskedHandover),
})
export type MemberList = Static<typeof MemberList>

const whichPart = Type.Optional(
  Type.Interface([Part], {}, { description: 'Only with `partial`, and then it has to be there' }),
)
export const MemberSettings = Type.Object(
  { role: Type.Optional(MemberRole), part: whichPart, isNotified: Type.Optional(Type.Boolean()) },
  { minProperties: 1, additionalProperties: false },
)
export type MemberSettings = Static<typeof MemberSettings>

export const NewMember = Type.Object({
  email: Type.Optional(Type.String({ maxLength: 254 })),
  group: Type.Optional(Type.String({ maxLength: 200, description: 'If there is no address' })),
  role: MemberRole,
  part: whichPart,
})
export type NewMember = Static<typeof NewMember>

/** After taking somebody out: how it still can enter. */
export const Remaining = Type.Object({
  groups: Type.Array(Type.String(), { description: 'The ones in which it is' }),
  isForEveryone: Type.Boolean({ description: 'Whoever signs in can' }),
})
export type Remaining = Static<typeof Remaining>

export const Everyone = Type.Object({
  role: Type.Optional(
    Type.Enum(['viewer', 'editor'], { description: 'Nothing to leave it only for the list' }),
  ),
})
export type Everyone = Static<typeof Everyone>

/** The form of a link, for who has just opened it. */
export const Joined = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  role: Role,
  isPublished: Type.Boolean(),
})
export type Joined = Static<typeof Joined>
