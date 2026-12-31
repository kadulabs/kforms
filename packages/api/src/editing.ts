import type { Form } from '@kforms/core'
import { Type, type Static } from 'typebox'
import { WrittenForm } from './written-form.ts'

/** It is read with `core`, that says everything that is wrong. */
const Definition = Type.Unsafe<Form>(Type.Unknown({ description: 'A form, that can be half done' }))

export const NewForm = Type.Object({
  form: Definition,
  collection: Type.Optional(
    Type.String({ format: 'uuid', description: 'One of who creates it, to put it there' }),
  ),
})
export type NewForm = Static<typeof NewForm>

/** What is published. To change it is to publish another one. */
export const Version = Type.Object({
  version: Type.Integer({ description: 'They are counted from 1' }),
  publishedAt: Type.String({ format: 'date-time' }),
})
export type Version = Static<typeof Version>

export const PublishedDraft = Type.Object({ ...Version.properties, form: WrittenForm })
export type PublishedDraft = Static<typeof PublishedDraft>

/** Somebody that has changed a part of a draft. */
export const DraftAuthor = Type.Object({
  part: Type.String({
    description:
      'The identifier of a page, a block or a question, or `/card`, `/look`, `/languages` or `/order` for what is of the whole form',
  }),
  name: Type.String(),
  email: Type.String(),
  isYou: Type.Boolean(),
  revision: Type.Integer({ description: 'The last one in which they changed it' }),
})
export type DraftAuthor = Static<typeof DraftAuthor>

/** What who edits it is writing, and what it had said when it was published, if it has been. */
export const Draft = Type.Object({
  id: Type.String({ description: 'It does not change, and the address can' }),
  form: WrittenForm,
  revision: Type.Integer(),
  savedAt: Type.String({ format: 'date-time' }),
  published: Type.Optional(PublishedDraft),
  authors: Type.Array(DraftAuthor, {
    description:
      'Who has changed it since it was published, or since there is one. First, who has done it last',
  }),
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
export const NewVersion = Type.Object({
  revision: lastRevision,
  seen: Type.Optional(
    Type.Object(
      {
        form: Definition,
        version: Type.Optional(
          Type.Integer({
            description: 'The one that was published then. If there is another one, it is refused',
          }),
        ),
      },
      {
        description:
          'What it said in that revision. With it, that is what is published, also if it is not the last one any more',
      },
    ),
  ),
})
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

/** What the browser of who has the editor open says every few seconds. */
export const Presence = Type.Object({
  place: Type.Optional(
    Type.String({
      maxLength: 200,
      description:
        'What is chosen: the identifier of a part, or `/look` or `/languages`. Without it, the data of the form',
    }),
  ),
  writing: Type.Optional(
    Type.String({ maxLength: 400, description: 'The field of the editor where something is being written' }),
  ),
  isActive: Type.Boolean({ description: 'Something has been done since the last time' }),
  isInFront: Type.Boolean({ description: 'The window is the one that is being used' }),
})
export type Presence = Static<typeof Presence>

export const OtherEditor = Type.Object({
  id: Type.String(),
  name: Type.String(),
  email: Type.String(),
  colour: Type.Integer({ description: 'From 1 to 5, to tell one from another while they are there' }),
  place: Type.Optional(Type.String()),
  writing: Type.Optional(Type.String()),
  isIdle: Type.Boolean({ description: 'Nothing has been done for some minutes' }),
})
export type OtherEditor = Static<typeof OtherEditor>

/** Who else is changing the form now, and the revision that there is. */
export const EditingNow = Type.Object({
  slug: Type.String({ description: 'Its address can have been changed' }),
  revision: Type.Integer(),
  people: Type.Array(OtherEditor),
})
export type EditingNow = Static<typeof EditingNow>
