import { Form } from '@kforms/core'
import { Type, type Static } from 'typebox'

/** It is read with `core`, that says everything that is wrong. */
const Definition = Type.Unsafe<Form>(Type.Unknown({ description: 'A form, that can be half done' }))

export const NewForm = Type.Object({ form: Definition })
export type NewForm = Static<typeof NewForm>

/** What is published. To change it is to publish another one. */
export const Version = Type.Object({
  version: Type.Integer({ description: 'They are counted from 1' }),
  publishedAt: Type.String({ format: 'date-time' }),
})
export type Version = Static<typeof Version>

export const PublishedDraft = Type.Object({ ...Version.properties, form: Form })
export type PublishedDraft = Static<typeof PublishedDraft>

/** What its owner is writing, and what it had said when it was published, if it has been. */
export const Draft = Type.Object({
  id: Type.String({ description: 'It does not change, and the address can' }),
  form: Form,
  revision: Type.Integer(),
  savedAt: Type.String({ format: 'date-time' }),
  published: Type.Optional(PublishedDraft),
})
export type Draft = Static<typeof Draft>

const lastRevision = Type.Integer({
  minimum: 1,
  maximum: 2_147_483_647,
  description: 'The one that has been seen. If it is not the last one, it is refused',
})
export const DraftChange = Type.Object({ form: Definition, revision: lastRevision })
export type DraftChange = Static<typeof DraftChange>

/** The draft, to publish it. */
export const NewVersion = Type.Object({ revision: lastRevision })
export type NewVersion = Static<typeof NewVersion>

export const SavedDraft = Type.Object({
  revision: Type.Integer(),
  savedAt: Type.String({ format: 'date-time' }),
})
export type SavedDraft = Static<typeof SavedDraft>

export const FormAddress = Type.Object({
  slug: Type.String({ description: 'After the name of the server' }),
})
export type FormAddress = Static<typeof FormAddress>

/** For a poster, or to say it aloud. It is always the same one, whatever address the form has. */
export const ShortAddress = Type.Object({
  short: Type.String({ description: 'After the name of the server, as the other one' }),
})
export type ShortAddress = Static<typeof ShortAddress>
