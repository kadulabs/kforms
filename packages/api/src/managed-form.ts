import { Type, type Static } from 'typebox'

/** A form for who has created it, or can see its submissions. */
export const ManagedForm = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  state: Type.Enum(['draft', 'open'], {
    description: 'An open one receives submissions. A draft has never been published',
  }),
  submissions: Type.Integer({ description: 'How many it has received' }),
  lastSubmissionAt: Type.Optional(Type.String({ format: 'date-time' })),
  isOwn: Type.Boolean(),
  owner: Type.String({ description: 'The name of who has created it' }),
})
export type ManagedForm = Static<typeof ManagedForm>

export const ManagedFormList = Type.Object({ forms: Type.Array(ManagedForm) })
export type ManagedFormList = Static<typeof ManagedFormList>
