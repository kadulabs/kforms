import { Form, Outline } from '@kforms/core'
import { Type, type Static } from 'typebox'

/** What is read in a list. */
export const FormSummary = Type.Object({
  slug: Type.String({ description: 'Its address, after the name of the server' }),
  title: Type.String(),
  summary: Type.Optional(Type.String()),
})
export type FormSummary = Static<typeof FormSummary>

export const FormList = Type.Object({ forms: Type.Array(FormSummary) })
export type FormList = Static<typeof FormList>

/** Who is going to answer, if the form asks for the account. */
export const Respondent = Type.Object({
  id: Type.String(),
  name: Type.String(),
  email: Type.String(),
  isAnonymous: Type.Boolean({ description: 'Then its name is not kept with the submission' }),
  isOnce: Type.Boolean({ description: 'Then it is kept that it has answered, apart from the submission' }),
})
export type Respondent = Static<typeof Respondent>

/** A form to answer it. */
export const PublishedForm = Type.Object({
  slug: Type.String(),
  version: Type.Integer(),
  form: Form,
  respondent: Type.Optional(Respondent),
})
export type PublishedForm = Static<typeof PublishedForm>

/** What is said of a form to who cannot answer it now. Its questions, no. */
export const RefusedForm = Type.Object({
  slug: Type.String(),
  reason: Type.Enum(['closed', 'not_signed_in', 'not_allowed', 'already_answered']),
  isAnonymous: Type.Optional(
    Type.Boolean({ description: 'For who has not signed in yet: whether its name will be kept' }),
  ),
  account: Type.Optional(
    Type.String({ description: 'For who is not in its list: the address that it has signed in with' }),
  ),
  ...Type.Pick(Outline, ['language', 'title', 'description', 'audience', 'responsible', 'contact'])
    .properties,
})
export type RefusedForm = Static<typeof RefusedForm>
