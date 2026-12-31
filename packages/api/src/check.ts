import { QuestionScore } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { Submission } from './submission.ts'
import { WrittenForm } from './written-form.ts'

/** To know whether an answer is right before sending it, in a questionnaire to practise. */
export const AnswerToCheck = Type.Object({
  version: Submission.properties.version,
  question: Type.String({ maxLength: 100 }),
  answer: Type.Unknown(),
})
export type AnswerToCheck = Static<typeof AnswerToCheck>

/** The form only has that question, with everything that is said of its right answer. Nothing of this is kept. */
export const CheckedAnswer = Type.Object({ mark: QuestionScore, form: WrittenForm })
export type CheckedAnswer = Static<typeof CheckedAnswer>
