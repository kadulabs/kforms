import { Mark } from '@kaduforms/core'
import { type Static, Type } from 'typebox'

/** Something that a form writes with what each submission says. */
export const LetterTitle = Type.Object({ id: Type.String(), title: Type.String() })
export type LetterTitle = Static<typeof LetterTitle>

/** Each run has its own text, so it does not say where it is. */
const { from: _from, to: _to, ...look } = Mark.properties
const Run = Type.Object({ text: Type.String(), ...look })
const Part = Type.Union([
  Type.Object({
    kind: Type.Enum(['text', 'dots', 'numbers']),
    first: Type.Integer({ description: 'The number of its first line, in a list that has them' }),
    lines: Type.Array(Type.Array(Run)),
  }),
  Type.Object({
    kind: Type.Literal('table'),
    label: Type.String(),
    columns: Type.Array(Type.Object({ label: Type.String(), isNumber: Type.Boolean() })),
    rows: Type.Array(Type.Array(Type.String(), { description: 'One for each column' })),
  }),
  Type.Object({
    kind: Type.Literal('answers'),
    parts: Type.Array(
      Type.Object({
        title: Type.String({ description: 'The one of its block. Blank if it has none' }),
        answers: Type.Array(Type.Object({ label: Type.String(), lines: Type.Array(Type.String()) })),
      }),
    ),
  }),
])

/** A letter with the data of a submission already in their place. It is written each time, so it always says what there is now. */
export const WrittenLetter = Type.Object({
  ...LetterTitle.properties,
  number: Type.String({ description: 'The one of the submission' }),
  submittedAt: Type.String({ format: 'date-time' }),
  isReceived: Type.Optional(
    Type.Boolean({ description: 'Its person has not sent it: who manages the form has written it' }),
  ),
  formTitle: Type.String(),
  language: Type.String({ description: 'The one in which it is written' }),
  isDraft: Type.Optional(
    Type.Boolean({ description: 'Who has sent it still cannot read it: the request is in another state' }),
  ),
  isOnlyForTeam: Type.Optional(Type.Boolean({ description: 'Who has sent it never reads it' })),
  parts: Type.Array(Part),
})
export type WrittenLetter = Static<typeof WrittenLetter>
