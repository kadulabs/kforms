import { Type, type Static } from 'typebox'

/** Somebody that can see the submissions of a form. */
export const Member = Type.Object({
  id: Type.String(),
  name: Type.Optional(Type.String({ description: 'Nothing if it has not entered yet' })),
  email: Type.String(),
  role: Type.Union([Type.Literal('owner'), Type.Literal('viewer'), Type.Literal('invited')], {
    description: 'The invited ones will be viewers when they enter',
  }),
  isNotified: Type.Optional(
    Type.Boolean({
      description:
        'Whether it receives an email with each submission. Nothing if it cannot: it has not entered, nobody has checked its address, or no email is sent here',
    }),
  ),
})
export type Member = Static<typeof Member>

export const MemberList = Type.Object({ members: Type.Array(Member) })
export type MemberList = Static<typeof MemberList>

export const MemberSettings = Type.Object({ isNotified: Type.Boolean() })
export type MemberSettings = Static<typeof MemberSettings>

export const NewMember = Type.Object({ email: Type.String({ maxLength: 254 }) })
export type NewMember = Static<typeof NewMember>
