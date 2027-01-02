import { Type, type Static } from 'typebox'

/** What was sent before another one, or after it. */
export const LinkedSubmission = Type.Object({
  number: Type.String(),
  title: Type.String({ description: 'The one of its form, in the language in which it was answered' }),
  language: Type.String({ description: 'The one of the title' }),
  slug: Type.Optional(
    Type.String({ description: 'The address of its form, for who manages it. Nothing if it cannot be seen' }),
  ),
})
export type LinkedSubmission = Static<typeof LinkedSubmission>
