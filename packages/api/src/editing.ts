import { Form } from '@kforms/core'
import { Type, type Static } from 'typebox'

/** It is read with `core`, that says everything that is wrong. */
const Definition = Type.Unsafe<Form>(Type.Unknown({ description: 'A form, that can be half done' }))

export const NewForm = Type.Object({ form: Definition })
export type NewForm = Static<typeof NewForm>

/** What its owner is writing. */
export const Draft = Type.Object({
  id: Type.String({ description: 'It does not change, and the address can' }),
  form: Form,
  revision: Type.Integer(),
  savedAt: Type.String({ format: 'date-time' }),
})
export type Draft = Static<typeof Draft>

export const DraftChange = Type.Object({
  form: Definition,
  revision: Type.Integer({
    minimum: 1,
    maximum: 2_147_483_647,
    description: 'The one that it was made from. If it is not the last one, it is refused',
  }),
})
export type DraftChange = Static<typeof DraftChange>

export const SavedDraft = Type.Object({
  revision: Type.Integer(),
  savedAt: Type.String({ format: 'date-time' }),
})
export type SavedDraft = Static<typeof SavedDraft>

export const FormAddress = Type.Object({
  slug: Type.String({ description: 'After the name of the server' }),
})
export type FormAddress = Static<typeof FormAddress>
