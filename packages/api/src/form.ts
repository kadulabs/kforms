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

/** A form to answer it. */
export const PublishedForm = Type.Object({ slug: Type.String(), version: Type.Integer(), form: Form })
export type PublishedForm = Static<typeof PublishedForm>

/** What is said of a form that does not receive submissions any more. Its questions, no: they can be the ones of the next time. */
export const ClosedForm = Type.Object({
  slug: Type.String(),
  isClosed: Type.Literal(true),
  ...Type.Pick(Outline, ['language', 'title', 'responsible', 'contact']).properties,
})
export type ClosedForm = Static<typeof ClosedForm>
