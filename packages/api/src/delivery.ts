import { type Static, Type } from 'typebox'
import { EmailFailure } from './invitations.ts'
import { WrittenForm } from './written-form.ts'
import { FilledSheet, mostSheetRows, SheetToFillIn } from './team-sheet.ts'

// A form that nobody answers: who manages it writes one submission for each person, in a spreadsheet, and each person reads its
// own.

const left = Type.Optional(
  Type.Integer({
    description:
      'How many more emails can be asked for today, with the invitations. Nothing if there is no server of email',
  }),
)

/** What can be written for each person. */
export const DeliverySheet = Type.Object({
  form: Type.Optional(WrittenForm),
  left,
  columns: Type.Array(
    Type.Object({
      id: Type.String({ description: 'In a scale each row is a column, and it is `question.row`' }),
      heading: Type.String({ description: 'As it is in the file that is downloaded' }),
      isRequired: Type.Boolean({ description: 'It cannot be blank' }),
    }),
  ),
  notInSheet: Type.Array(Type.String(), {
    description: 'The questions that stay blank: a spreadsheet cannot have what they ask for',
  }),
})
export type DeliverySheet = Static<typeof DeliverySheet>

/** What somebody has written in it. */
export const SheetToDeliver = Type.Object(
  {
    ...SheetToFillIn.properties,
    columns: Type.Array(Type.String({ maxLength: 200 }), { maxItems: 500, uniqueItems: true }),
    rows: Type.Array(
      Type.Object(
        {
          email: Type.String({
            maxLength: 320,
            description: 'Whose it is. Blank, only if it has a number',
          }),
          number: Type.Optional(
            Type.String({ maxLength: 100, description: 'To change one that there already is' }),
          ),
          cells: SheetToFillIn.properties.rows.items.properties.cells,
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: mostSheetRows },
    ),
    isTold: Type.Optional(
      Type.Boolean({ description: 'Once they are kept, each new one is told to its person by email' }),
    ),
  },
  { additionalProperties: false },
)
export type SheetToDeliver = Static<typeof SheetToDeliver>

const { isSaved, seen, same, wrong, problems, changes } = FilledSheet.properties
const { row, label, problem } = problems.items.properties

/** What arrives, or what would arrive, with a spreadsheet. */
export const DeliveredSheet = Type.Object({
  isSaved,
  seen,
  added: Type.Integer({ description: 'The new ones' }),
  changed: Type.Integer({ description: 'The ones that there were, and say another thing' }),
  deliveries: Type.Array(
    Type.Object({
      email: Type.String(),
      number: Type.Optional(Type.String({ description: 'Only if it was already there' })),
      changed: changes.items.properties.changed,
    }),
    { description: 'The first ones. Of a new one, all that it says' },
  ),
  withoutAccount: Type.Integer({
    description: 'How many of the new ones are for somebody who has never signed in here',
  }),
  left,
  same,
  wrong,
  problems: Type.Array(
    Type.Object({
      row,
      of: Type.String({ description: 'The address or, if it has none, the number' }),
      label,
      problem,
    }),
    { description: 'The first ones' },
  ),
})
export type DeliveredSheet = Static<typeof DeliveredSheet>

/** What somebody writes by hand for one person, or what changes in one that there is. */
export const OneToDeliver = Type.Object(
  {
    email: Type.String({ maxLength: 320 }),
    answers: Type.Record(Type.String(), Type.Unknown()),
    isTold: Type.Boolean({
      description: 'Its person is told by email. In one that there was, only if it is for another address',
    }),
    changedAt: Type.Optional(
      Type.String({ format: 'date-time', description: 'When what is being seen was changed the last time' }),
    ),
  },
  { additionalProperties: false },
)
export type OneToDeliver = Static<typeof OneToDeliver>

export const DeliveredOne = Type.Object({ number: Type.String() })
export type DeliveredOne = Static<typeof DeliveredOne>

/** Which ones are told by email now: the ones that nobody was told of, or the ones whose email could not be sent. */
export const NoticesToSend = Type.Object({ which: Type.Enum(['untold', 'failed']) })
export type NoticesToSend = Static<typeof NoticesToSend>

export const SentNotices = Type.Object({ total: Type.Integer() })
export type SentNotices = Static<typeof SentNotices>

/** If its person was going to be told that it is there. */
export const DeliveryNotice = Type.Object({
  state: Type.Enum(['waiting', 'sent', 'failed']),
  sentAt: Type.Optional(
    Type.String({ format: 'date-time', description: 'When the server of email accepted it' }),
  ),
  failure: Type.Optional(EmailFailure),
})
export type DeliveryNotice = Static<typeof DeliveryNotice>
