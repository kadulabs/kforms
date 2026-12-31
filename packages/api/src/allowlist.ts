import { Type, type Static } from 'typebox'

/** Somebody, or a group, that can answer a form that is not for everybody. */
export const Allowed = Type.Object({
  id: Type.String(),
  email: Type.Optional(Type.String({ description: 'Nothing if it is a group' })),
  name: Type.Optional(Type.String({ description: 'Of the group, or of who has entered with that address' })),
  hasEntered: Type.Boolean({ description: 'If nobody has, it may be badly written' }),
})
export type Allowed = Static<typeof Allowed>

export const Allowlist = Type.Object({
  allowed: Type.Array(Allowed),
  groups: Type.Array(Type.String(), { description: 'The ones that are known, and are not in the list' }),
})
export type Allowlist = Static<typeof Allowlist>

/** What is added to the list. If one of the addresses is not right, none of them is added. */
export const NewAllowed = Type.Object(
  {
    emails: Type.Optional(Type.Array(Type.String({ maxLength: 254 }), { maxItems: 2000 })),
    group: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
  },
  { additionalProperties: false, minProperties: 1 },
)
export type NewAllowed = Static<typeof NewAllowed>
