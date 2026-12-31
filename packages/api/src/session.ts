import { Type, type Static } from 'typebox'

/** Who has signed in. */
export const Person = Type.Object({
  name: Type.String(),
  email: Type.String(),
  mayCreateForms: Type.Boolean(),
})
export type Person = Static<typeof Person>

export const Session = Type.Object({
  person: Person,
  managesForms: Type.Boolean({ description: 'It can create forms, or see what others have received' }),
  toReview: Type.Optional(
    Type.Integer({
      description:
        'For who runs the installation, how many forms somebody has told about, with nothing decided yet',
    }),
  ),
})
export type Session = Static<typeof Session>

/** Where the browser has to go. */
export const Next = Type.Object({ next: Type.String() })
export type Next = Static<typeof Next>
