import { type Question, QuestionScore } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { Mark } from './managed-submission.ts'

/** A question as it was asked. As the forms, it was already reviewed when it was kept. */
const WrittenQuestion = Type.Unsafe<Question>(Type.Unknown({ description: 'The definition of a question' }))

export const QuestionToCorrect = Type.Object({
  id: Type.String(),
  label: Type.String(),
  isByPerson: Type.Boolean({ description: 'A person corrects it, and not only its right answer' }),
  pending: Type.Integer({ description: 'How many answers are still to be corrected' }),
  right: Type.Integer(),
  partly: Type.Integer(),
  wrong: Type.Integer(),
  blank: Type.Integer({ description: 'How many people saw it and did not answer it' }),
})
export type QuestionToCorrect = Static<typeof QuestionToCorrect>

const asked = {
  variant: Type.Integer({ description: 'Which one of the `variants` was answered' }),
  answer: Type.Unknown(),
  /** What it has by itself, without what a person has given it. */
  own: QuestionScore,
}

/** An answer that a person corrects. */
export const AnswerToCorrect = Type.Object({
  ...asked,
  number: Type.String({ description: 'Of its submission' }),
  mark: Type.Optional(Mark),
  person: Type.Optional(Type.String({ description: 'Who has sent it. Nothing if it is not known' })),
  isReleased: Type.Optional(
    Type.Boolean({ description: 'Who has sent it knows its score, and sees at once what changes' }),
  ),
})
export type AnswerToCorrect = Static<typeof AnswerToCorrect>

/** The answers that say the same, and have the same points. */
export const SameAnswers = Type.Object({
  ...asked,
  total: Type.Integer(),
  points: Type.Optional(Type.Number({ description: 'The ones that a person has given them' })),
  isAccepted: Type.Optional(
    Type.Boolean({ description: 'It is right because somebody accepted it after the form was published' }),
  ),
})
export type SameAnswers = Static<typeof SameAnswers>

/** That something that nobody had thought of is also right, for all the ones that say it. */
export const AcceptedAnswer = Type.Object({
  answer: Type.String({ minLength: 1, maxLength: 500 }),
  isAccepted: Type.Boolean({ description: 'If not, what was accepted before no longer is' }),
})
export type AcceptedAnswer = Static<typeof AcceptedAnswer>
export const AcceptedIn = Type.Object({
  changed: Type.Integer({ description: 'How many answers have other points now' }),
})
export type AcceptedIn = Static<typeof AcceptedIn>

/** What everybody has answered to each question of a questionnaire. */
export const Corrections = Type.Object({
  total: Type.Integer({ description: 'All that the form has received' }),
  questions: Type.Array(QuestionToCorrect, {
    description:
      'The ones that are worth points: the ones of the last version, and the ones that were in others',
  }),
  current: Type.Optional(
    Type.Object(
      {
        id: Type.String(),
        variants: Type.Array(WrittenQuestion, {
          description: 'It can have changed from a version to another one. First, the last one',
        }),
        answers: Type.Optional(
          Type.Array(AnswerToCorrect, {
            description:
              'If a person corrects it. Their order is always the same, and it does not say anything',
          }),
        ),
        same: Type.Optional(
          Type.Array(SameAnswers, {
            description: 'If it is corrected by itself. First, what more people say',
          }),
        ),
      },
      { description: 'The one that is asked for. Nothing without any question' },
    ),
  ),
})
export type Corrections = Static<typeof Corrections>
