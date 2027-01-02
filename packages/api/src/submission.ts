import { Score } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { LetterTitle } from './letter.ts'
import { MessageIn } from './form.ts'
import { NextForm } from './next-form.ts'
import { WrittenForm } from './written-form.ts'

/** What is sent when a form is finished. */
export const Submission = Type.Object({
  version: Type.Integer({
    minimum: 1,
    maximum: 2_147_483_647,
    description: 'The version of the form that was open',
  }),
  key: Type.String({
    format: 'uuid',
    description: 'It is chosen before sending. If it is repeated, there is only one submission',
  }),
  answers: Type.Record(Type.String(), Type.Unknown(), { description: 'By the identifier of each question' }),
  seconds: Type.Optional(
    Type.Integer({
      minimum: 0,
      maximum: 1_000_000_000,
      description:
        'How long ago it was begun. The clock of the browser can be wrong, so it does not say when',
    }),
  ),
  language: Type.Optional(
    Type.String({
      maxLength: 20,
      description:
        'The one in which it has been read, if the form has several. It is not kept if it is none of them',
    }),
  ),
  isAnonymous: Type.Optional(
    Type.Boolean({
      description:
        'What the page has said to who sends it, if the form asks for the account. If its name would be kept without having said it, it is refused',
    }),
  ),
  invitation: Type.Optional(
    Type.String({
      maxLength: 20,
      description: 'What the link had, if it came with an invitation: then it is known that it has answered',
    }),
  ),
  after: Type.Optional(
    Type.String({
      format: 'uuid',
      description:
        'What was said of the next form when it was offered, if it was opened from another submission',
    }),
  ),
})
export type Submission = Static<typeof Submission>

export const Receipt = Type.Object({
  number: Type.String({ description: 'To ask about the submission' }),
  submittedAt: Type.String({ format: 'date-time' }),
  message: Type.Optional(Type.String({ description: 'What the owner of the form says to who has answered' })),
  messageIn: Type.Optional(MessageIn),
  offersAnother: Type.Boolean({ description: 'Whether to offer to send another one' }),
  isNamed: Type.Boolean({
    description: 'Whether it has the name of who has sent it, that can read it again',
  }),
  canChange: Type.Boolean({ description: 'Whether that person can also change it, while the form is open' }),
  letters: Type.Optional(
    Type.Array(LetterTitle, { description: 'What can already be read, written with what it says' }),
  ),
  isRequest: Type.Optional(
    Type.Boolean({ description: 'Somebody is going to review it, and it can be seen in what state it is' }),
  ),
  code: Type.Optional(
    Type.String({
      description: 'Of the link to see it, if it is a request and the name of who sends it is not kept',
    }),
  ),
  copyTo: Type.Optional(
    Type.String({ description: 'The address where a copy is going to arrive, if there is one' }),
  ),
  isTimeOver: Type.Optional(
    Type.Boolean({ description: 'It was sent because the time was over, with what there was' }),
  ),
  next: Type.Optional(Type.Array(NextForm, { description: 'Other forms that can be answered now after it' })),
  /** Its form says also what can be known of the right answers. Nothing if it is not a questionnaire, or if nothing is told. */
  result: Type.Optional(Type.Object({ score: Score, form: Type.Optional(WrittenForm) })),
  isScoreLater: Type.Optional(
    Type.Boolean({ description: 'Its score will be known when somebody publishes it' }),
  ),
  scoreTo: Type.Optional(
    Type.String({
      description:
        'The address that it has written, if a link to read its score can arrive there: without an account there is no other way',
    }),
  ),
})
export type Receipt = Static<typeof Receipt>
