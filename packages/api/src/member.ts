import { Type, type Static } from 'typebox'

/** Somebody that can see the submissions of a form. */
export const Member = Type.Object({
  id: Type.String(),
  name: Type.Optional(Type.String({ description: 'Nothing if it has not entered yet' })),
  email: Type.String(),
  role: Type.Union([Type.Literal('owner'), Type.Literal('viewer'), Type.Literal('invited')], {
    description: 'The invited ones will be viewers when they enter',
  }),
})
export type Member = Static<typeof Member>

export const MemberList = Type.Object({ members: Type.Array(Member) })
export type MemberList = Static<typeof MemberList>

export const NewMember = Type.Object({ email: Type.String({ maxLength: 254 }) })
export type NewMember = Static<typeof NewMember>
