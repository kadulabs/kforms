import { Type, type Static } from 'typebox'
import { Doubts } from './doubt.ts'
import { Respondent, score } from './form.ts'
import { Receipt, Submission } from './submission.ts'
import { WrittenForm } from './written-form.ts'

// What is being answered with a time limit.

/** To begin. The time runs since then. */
export const NewAttempt = Type.Pick(Submission, ['isAnonymous', 'language', 'invitation'])
export type NewAttempt = Static<typeof NewAttempt>

export const AttemptId = Type.Object({
  id: Type.String({
    format: 'uuid',
    description: 'It cannot be guessed: without a name, it is of who has it',
  }),
})
export type AttemptId = Static<typeof AttemptId>

const secondsLeft = Type.Number({ description: 'Less than nothing, if it is about to be sent' })

/** What is written: all of it, each time. It can be half done. */
export const AttemptAnswers = Type.Pick(Submission, ['answers', 'language'])
export type AttemptAnswers = Static<typeof AttemptAnswers>

export const SavedAttempt = Type.Object({ secondsLeft })
export type SavedAttempt = Static<typeof SavedAttempt>

/** While there is time. */
export const RunningAttempt = Type.Object({
  id: AttemptId.properties.id,
  slug: Type.String(),
  version: Type.Integer(),
  form: WrittenForm,
  score,
  minutes: Type.Integer({ description: 'The ones that there were when it began' }),
  secondsLeft,
  answers: AttemptAnswers.properties.answers,
  respondent: Type.Optional(Respondent),
  doubts: Type.Optional(Doubts),
})
export type RunningAttempt = Static<typeof RunningAttempt>

/** When it has been sent, by its person or because the time was over. */
export const SentAttempt = Type.Object({
  slug: Type.String(),
  form: WrittenForm,
  answers: AttemptAnswers.properties.answers,
  receipt: Receipt,
})
export type SentAttempt = Static<typeof SentAttempt>
