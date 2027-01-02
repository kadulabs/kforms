import { emailParts } from '@kaduforms/core'
import { Type, type Static } from 'typebox'

/** Why what has arrived is not a submission. */
export const Discarded = Type.Enum(
  ['automatic', 'undelivered', 'list', 'no-reply', 'junk', 'too-many', 'suspended'],
  {
    description:
      'A program has written it, somebody could not receive what was sent, it was for a list of people, it says that nobody reads what is replied, its server thought that it was not wanted, its address had sent too many in an hour, or the form was suspended',
  },
)
export type Discarded = Static<typeof Discarded>

/** Something that came with an email and is not here. */
export const LostFile = Type.Object({
  name: Type.String(),
  why: Type.Enum(['virus', 'program', 'too-heavy', 'no-files'], {
    description: 'With `no-files`, nothing can be attached in this installation',
  }),
})
export type LostFile = Static<typeof LostFile>

/** Something that came with an email. */
export const ReceivedFile = Type.Object({
  id: Type.String({ format: 'uuid' }),
  name: Type.String(),
  size: Type.Integer({ description: 'In bytes' }),
})

/** What has arrived. Nobody has checked who has written it. */
const EmailContent = Type.Object({
  at: Type.String({ format: 'date-time', description: 'When it arrived here' }),
  from: Type.Optional(
    Type.Object({
      name: Type.Optional(Type.String()),
      address: Type.String(),
    }),
  ),
  subject: Type.String(),
  text: Type.String({ description: 'All of it, with its signature and what it answers to' }),
  lost: Type.Array(LostFile),
})

/** The one with which a submission began. */
export const SubmissionEmail = Type.Object({
  ...EmailContent.properties,
  files: Type.Array(ReceivedFile, { description: 'What came with it, also if it is an answer' }),
  original: Type.Optional(
    Type.String({ description: 'The identifier of the file that has it as it arrived' }),
  ),
})
export type SubmissionEmail = Static<typeof SubmissionEmail>

/** One that did not look like a request. It is here for some days. */
export const DiscardedEmail = Type.Object({
  id: Type.String({ format: 'uuid' }),
  ...EmailContent.properties,
  files: Type.Array(Type.String(), { description: 'The names of what came with it' }),
  why: Discarded,
  answersTo: Type.Optional(
    Type.String({ description: 'The number of the request to which it answers, if it is one' }),
  ),
})
export type DiscardedEmail = Static<typeof DiscardedEmail>

/** The last ones, from the last one. */
export const DiscardedEmails = Type.Object({
  emails: Type.Array(DiscardedEmail),
  total: Type.Integer(),
  days: Type.Integer({ description: 'How long they are here' }),
})
export type DiscardedEmails = Static<typeof DiscardedEmails>

/** To which question each part of an email goes. What goes to none is only read in the email. */
export const EmailAnswers = Type.Partial(
  Type.Object(
    Object.fromEntries(emailParts.map((part) => [part, Type.String({ maxLength: 64 })])) as Record<
      (typeof emailParts)[number],
      ReturnType<typeof Type.String>
    >,
  ),
  { additionalProperties: false },
)
export type EmailAnswers = Static<typeof EmailAnswers>

const Offered = Type.Array(Type.Object({ id: Type.String(), label: Type.String() }))

/** Whether a form also takes what somebody sends by email. */
export const ByEmail = Type.Object({
  isOn: Type.Boolean(),
  address: Type.Optional(
    Type.String({
      description:
        'Where it has to be sent. Nothing if the one of the form is too long to be in one of these: it needs a short one',
    }),
  ),
  answers: EmailAnswers,
  questions: Type.Object(
    Object.fromEntries(emailParts.map((part) => [part, Offered])) as Record<
      (typeof emailParts)[number],
      typeof Offered
    >,
    { description: 'The ones to which each part can go' },
  ),
})
export type ByEmail = Static<typeof ByEmail>

/** Nothing if the one that is published is not a request, or if there is no mailbox. */
export const ByEmailIfAny = Type.Object({ byEmail: Type.Optional(ByEmail) })
export type ByEmailIfAny = Static<typeof ByEmailIfAny>

export const ByEmailChange = Type.Object(
  { isOn: Type.Boolean(), answers: Type.Optional(EmailAnswers) },
  { additionalProperties: false },
)
export type ByEmailChange = Static<typeof ByEmailChange>
