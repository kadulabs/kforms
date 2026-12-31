import { Type, type Static } from 'typebox'

/** A form for who has created it, or can see its submissions. */
export const ManagedForm = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  state: Type.Enum(['draft', 'open', 'closed'], {
    description: 'An open one receives submissions. A draft has never been published',
  }),
  isListed: Type.Boolean({ description: 'Whether it is in the home page, while it is open' }),
  needsAccount: Type.Boolean({ description: 'Only who has signed in can answer it' }),
  isLimited: Type.Boolean({ description: 'Only who is in its list. Only if it asks for the account' }),
  isAnonymous: Type.Boolean({
    description: 'Who has sent each submission is not kept. Only if it asks for the account',
  }),
  isOnce: Type.Boolean({ description: 'One submission from each person. Only if it asks for the account' }),
  allowed: Type.Integer({ description: 'How many people and groups are in its list' }),
  submissions: Type.Integer({ description: 'How many it has received' }),
  lastSubmissionAt: Type.Optional(Type.String({ format: 'date-time' })),
  isOwn: Type.Boolean(),
  owner: Type.String({ description: 'The name of who has created it' }),
  notified: Type.Optional(
    Type.Integer({
      description:
        'How many people receive an email with each submission, only for its owner. Nothing if no email is sent here',
    }),
  ),
})
export type ManagedForm = Static<typeof ManagedForm>

export const ManagedFormList = Type.Object({ forms: Type.Array(ManagedForm) })
export type ManagedFormList = Static<typeof ManagedFormList>

/** What its owner decides about it, apart from what it says. */
export const FormSettings = Type.Partial(
  Type.Object(
    {
      state: Type.Enum(['open', 'closed']),
      ...Type.Pick(ManagedForm, ['isListed', 'needsAccount', 'isLimited', 'isAnonymous', 'isOnce'])
        .properties,
    },
    { additionalProperties: false, minProperties: 1 },
  ),
)
export type FormSettings = Static<typeof FormSettings>
