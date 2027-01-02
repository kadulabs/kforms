import { type Static, Type } from 'typebox'
import { EmailFailure, Mailing } from './invitations.ts'

/** One of the submissions that have arrived of an option. */
const Arrived = Type.Object({
  number: Type.String(),
  submittedAt: Type.String({ format: 'date-time' }),
  person: Type.Optional(Type.String({ description: 'Who has sent it, if it is known' })),
})

/** Who has to send something of what is awaited, and what has been written to it. */
export const PersonInCharge = Type.Object({
  email: Type.String(),
  remindedAt: Type.Optional(Type.String({ format: 'date-time' })),
  isWaiting: Type.Optional(Type.Literal(true, { description: 'Its reminder is on its way' })),
  failure: Type.Optional(EmailFailure),
  hasOptedOut: Type.Optional(Type.Literal(true, { description: 'It does not want more emails' })),
  canBeReminded: Type.Boolean({ description: 'Not if it has received one in the last day' }),
})
export type PersonInCharge = Static<typeof PersonInCharge>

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
  inCharge: Type.Array(PersonInCharge, { description: 'Who has to send it' }),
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
export const Expected = Type.Object({
  questions: Type.Array(ExpectedAnswers),
  canRemind: Type.Boolean({
    description:
      'There is a server of email, and the form can be answered: who is in charge can be written to',
  }),
})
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

/** Who has to send what is missing of these ones. Each person, only once. */
export const inChargeOfMissing = (options: ExpectedOption[]): PersonInCharge[] => [
  ...new Map(
    options
      .filter((option) => stateOfExpected(option) === 'missing')
      .flatMap(({ inCharge }) => inCharge)
      .map((person) => [person.email, person]),
  ).values(),
]
/** The ones that can receive a reminder now. */
export const peopleToRemind = (options: ExpectedOption[]): PersonInCharge[] =>
  inChargeOfMissing(options).filter(({ canBeReminded }) => canBeReminded)

/** To write to who is in charge of what is missing. */
export const Reminders = Type.Object(
  {
    ...Mailing.properties,
    options: Type.Optional(
      Type.Array(Type.String(), {
        minItems: 1,
        maxItems: 10_000,
        description: 'Only to who is in charge of these ones',
      }),
    ),
  },
  { additionalProperties: false },
)
export type Reminders = Static<typeof Reminders>

/** To receive it before anybody else, as who is in charge of that option is going to. */
export const TrialReminder = Type.Object(
  { ...Mailing.properties, option: Type.Optional(Type.String()) },
  { additionalProperties: false },
)
export type TrialReminder = Static<typeof TrialReminder>

/** What the page to write it begins with. */
export const ReminderProposal = Type.Object({
  from: Type.String({ description: 'Who sends it, for who reads it' }),
  ...Mailing.properties,
  left: Type.Integer({ description: 'How many more people can be written to today' }),
})
export type ReminderProposal = Static<typeof ReminderProposal>
