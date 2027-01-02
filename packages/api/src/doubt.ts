import { languagePattern, type Mark } from '@kaduforms/core'
import { Type, type Static } from 'typebox'

// What who is answering a form asks about it, and what it is answered.

const at = Type.String({ format: 'date-time' })
const key = Type.String({ format: 'uuid' })
const part = Type.String({
  description: 'What it is about: the identifier of a page, of a block or of a question',
})

/** What somebody can write, in letters. */
export const longestDoubt = 2000
export const longestReply = 5000

/** What somebody has asked with its account. */
export const OwnDoubt = Type.Object({
  id: key,
  part,
  text: Type.String(),
  askedAt: at,
  closedAt: Type.Optional(
    Type.String({
      format: 'date-time',
      description: 'Without an answer, who manages the form has said that it does not need one',
    }),
  ),
  answer: Type.Optional(Type.String()),
})
export type OwnDoubt = Static<typeof OwnDoubt>

/** Who is answering a form can ask something about it. */
export const Doubts = Type.Object({
  isKnown: Type.Boolean({ description: 'Who asks has signed in. If not, it has to say its address' }),
  to: Type.Optional(
    Type.String({ description: 'The address of its account, if the answer also arrives there' }),
  ),
  own: Type.Array(OwnDoubt, { description: 'What it has already asked, from the first one' }),
})
export type Doubts = Static<typeof Doubts>

/** To ask something while a form is being answered. */
export const NewDoubt = Type.Object({
  key: Type.String({
    format: 'uuid',
    description: 'The browser makes it. If it is sent again, it is the same one',
  }),
  version: Type.Integer({ description: 'The one of the form that is open' }),
  part,
  text: Type.String({ minLength: 1, maxLength: longestDoubt }),
  email: Type.Optional(
    Type.String({ maxLength: 254, description: 'Where the answer arrives, for who has not signed in' }),
  ),
  language: Type.Optional(
    Type.String({ pattern: languagePattern, description: 'The one in which the form is being read' }),
  ),
  answers: Type.Optional(
    Type.Record(Type.String(), Type.Unknown(), {
      description:
        'What it has written in that page, by the identifier of each question, as it is. Only if it wants to send it, and never if the form is anonymous',
    }),
  ),
})
export type NewDoubt = Static<typeof NewDoubt>

/** One, for who manages the form. */
export const ReceivedDoubt = Type.Object({
  id: key,
  text: Type.String(),
  askedAt: at,
  person: Type.Optional(Type.String({ description: 'The name of who asks, if it did it with its account' })),
  email: Type.String({ description: 'The one of its account, or the one that it has written' }),
  language: Type.Optional(
    Type.String({ description: 'The one in which it was reading the form, if it had several' }),
  ),
  answered: Type.Optional(
    Type.Array(Type.Object({ label: Type.String(), lines: Type.Array(Type.String()) }), {
      description: 'What it had written in that page, if it wanted to send it',
    }),
  ),
  closed: Type.Optional(
    Type.Object(
      {
        at,
        by: Type.String({ description: 'The name of who did it' }),
        answer: Type.Optional(Type.String()),
        email: Type.Optional(
          Type.Enum(['waiting', 'sent', 'failed'], {
            description: 'How the one with the answer goes. Nothing if it is only read here',
          }),
        ),
      },
      { description: 'Without an answer, somebody has said that it does not need one' },
    ),
  ),
})
export type ReceivedDoubt = Static<typeof ReceivedDoubt>

const marks = Type.Optional(Type.Unsafe<Mark[]>(Type.Array(Type.Unknown())))
/** What the help says, and how it is seen. */
const help = {
  help: Type.Optional(Type.String()),
  moreHelp: Type.Optional(Type.String()),
  format: Type.Optional(Type.Object({ help: marks, moreHelp: marks })),
}

/** The ones about the same part of a form, next to the help that it already has. There can be none. */
export const DoubtsOfPart = Type.Object({
  part,
  kind: Type.Enum(['page', 'block', 'question']),
  name: Type.String({ description: 'Its title, or what it asks. It can be blank' }),
  page: Type.Optional(
    Type.Object(
      { number: Type.Integer(), title: Type.String() },
      { description: 'The one in which it is, if there are several' },
    ),
  ),
  isGone: Type.Optional(Type.Boolean({ description: 'It is no longer in the form' })),
  isToAccept: Type.Optional(
    Type.Boolean({ description: 'Its `help` is the text that is accepted, that is not changed as a help' }),
  ),
  ...help,
  translations: Type.Optional(
    Type.Record(Type.String(), Type.Object(help), {
      description: 'The same in the other languages that who answers can choose, if there are any',
    }),
  ),
  opinions: Type.Optional(
    Type.Object(
      { solved: Type.Integer(), unsolved: Type.Integer() },
      {
        description:
          'How many times who read `moreHelp`, as it is now, has said that it solved its doubt, and how many that it did not',
      },
    ),
  ),
  doubts: Type.Array(ReceivedDoubt, {
    description: 'First the ones that wait, from the oldest one, and then the others, from the last one',
  }),
})
export type DoubtsOfPart = Static<typeof DoubtsOfPart>

/** Who receives an email when there are new ones. */
export const DoubtNotices = Type.Object({
  isMine: Type.Optional(
    Type.Boolean({
      description: 'Whether who reads this does. Nothing if its address has not been checked',
    }),
  ),
  others: Type.Array(Type.String(), { description: 'The names of the other ones' }),
})
export type DoubtNotices = Static<typeof DoubtNotices>

/** Whether who reads them receives it. */
export const DoubtNoticeChoice = Type.Object({ isNotified: Type.Boolean() })

export const DoubtList = Type.Object({
  open: Type.Integer({ description: 'How many wait for an answer' }),
  closed: Type.Integer({ description: 'How many do not: of these, only the last ones are here' }),
  sendsEmail: Type.Boolean({ description: 'The answers arrive by email' }),
  published: Type.Optional(
    Type.Object({
      version: Type.Integer(),
      language: Type.String({ description: 'The one in which it was written' }),
    }),
  ),
  notices: Type.Optional(DoubtNotices),
  parts: Type.Array(DoubtsOfPart, {
    description:
      'The ones with doubts or with `moreHelp`. First the ones that have more of them waiting, and then in the order of the form',
  }),
})
export type DoubtList = Static<typeof DoubtList>

/** A form with some that nobody has answered. */
export const FormToAnswer = Type.Object({
  slug: Type.String(),
  title: Type.String(),
  open: Type.Integer({ description: 'How many of them' }),
  since: Type.String({ format: 'date-time', description: 'When the first one of them was asked' }),
})
export type FormToAnswer = Static<typeof FormToAnswer>

/** To answer one or several of them with the same text. */
export const DoubtReply = Type.Object({
  doubts: Type.Array(key, { minItems: 1, maxItems: 500, uniqueItems: true }),
  answer: Type.Optional(
    Type.String({
      minLength: 1,
      maxLength: longestReply,
      description: 'Without it, they are only closed: they do not need one',
    }),
  ),
})
export type DoubtReply = Static<typeof DoubtReply>

export const RepliedDoubts = Type.Object({
  done: Type.Array(key, { description: 'The others, somebody else had already answered them' }),
})
export type RepliedDoubts = Static<typeof RepliedDoubts>
