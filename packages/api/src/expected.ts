import { type Static, Type } from 'typebox'

/** One of the submissions that have arrived of an option. */
const Arrived = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  person: Type.Optional(Type.String({ description: 'Who has sent it, if it is known' })),
})

export const ExpectedOption = Type.Object({
  id: Type.String(),
  label: Type.String(),
  group: Type.Optional(
    Type.String({
      description:
        'With what answers to the other question it is offered, if its options depend on another one',
    }),
  ),
  total: Type.Integer({ description: 'How many submissions have arrived of it' }),
  latest: Type.Array(Arrived, { description: 'The last ones, if they are many' }),
  inCharge: Type.Array(Type.String(), { description: 'The emails of who has to send it' }),
  notNeeded: Type.Optional(
    Type.Object(
      {
        reason: Type.String(),
        by: Type.Optional(Type.String()),
        at: Type.String({ format: 'date-time' }),
      },
      { description: 'Nothing has to arrive of it, and why' },
    ),
  ),
})
export type ExpectedOption = Static<typeof ExpectedOption>

/** A question that says of what each submission is: one is awaited for each of its options. */
export const ExpectedAnswers = Type.Object({
  id: Type.String(),
  label: Type.String(),
  isOnce: Type.Boolean({ description: 'What has already arrived cannot be sent again' }),
  groupedBy: Type.Optional(Type.String({ description: 'The other question on which its options depend' })),
  options: Type.Array(ExpectedOption),
  others: Type.Object(
    {
      total: Type.Integer(),
      latest: Type.Array(Type.Object({ ...Arrived.properties, text: Type.String() })),
    },
    {
      description:
        'The submissions that say something that is not in the list: with their own words, or an option that there was before',
    },
  ),
})
export type ExpectedAnswers = Static<typeof ExpectedAnswers>

/** What has arrived, and what is missing. */
export const Expected = Type.Object({ questions: Type.Array(ExpectedAnswers) })
export type Expected = Static<typeof Expected>

export const longestReason = 300
/** Of some options of a question, whether something has to arrive. */
export const NotNeeded = Type.Object(
  {
    options: Type.Array(Type.String(), { minItems: 1, maxItems: 10_000 }),
    reason: Type.Optional(
      Type.String({
        pattern: String.raw`\S`,
        maxLength: longestReason,
        description: 'Why nothing has to arrive. Without it, it has to',
      }),
    ),
  },
  { additionalProperties: false },
)
export type NotNeeded = Static<typeof NotNeeded>

/** The people that have to send the same thing. */
export const mostInCharge = 5
/** Who has to send what is awaited of some options, instead of who was there. */
export const InCharge = Type.Object(
  {
    options: Type.Array(
      Type.Object(
        {
          option: Type.String(),
          emails: Type.Array(Type.String({ maxLength: 320 }), { maxItems: mostInCharge }),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 10_000 },
    ),
  },
  { additionalProperties: false },
)
export type InCharge = Static<typeof InCharge>

export type ExpectedState = 'arrived' | 'missing' | 'not-needed'
/** What has arrived has, also if somebody had said that it was not needed. */
export const stateOfExpected = ({ total, notNeeded }: ExpectedOption): ExpectedState =>
  total > 0 ? 'arrived' : notNeeded ? 'not-needed' : 'missing'
