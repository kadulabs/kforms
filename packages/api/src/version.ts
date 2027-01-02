import { Type, type Static } from 'typebox'
import { Version } from './editing.ts'
import { WrittenForm } from './written-form.ts'

/** One of the versions that a form has had, also the one that it has now. */
export const PastVersion = Type.Object({
  ...Version.properties,
  by: Type.Optional(
    Type.Object(
      { name: Type.String(), isYou: Type.Boolean() },
      { description: 'Who published it, if it is known' },
    ),
  ),
  note: Type.Optional(Type.String({ description: 'What who published it said of it' })),
  isOnlyHelp: Type.Boolean({
    description: 'It asks the same as the one before: only its help is another one',
  }),
  form: WrittenForm,
})
export type PastVersion = Static<typeof PastVersion>

export const VersionHistory = Type.Object({
  total: Type.Integer(),
  page: Type.Integer(),
  pageSize: Type.Integer(),
  versions: Type.Array(PastVersion, { description: 'From the last one to the first one' }),
  before: Type.Optional(
    Type.Object(
      { form: WrittenForm },
      { description: 'What the one before all of these said, to see what changed in the last one' },
    ),
  ),
})
export type VersionHistory = Static<typeof VersionHistory>
