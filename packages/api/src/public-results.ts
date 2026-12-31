import { Outline, QuizPart, SafeQuiz, SafeSummary } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { WrittenForm } from './written-form.ts'

/** What can be told of a question without letting anybody find out what a person has answered. */
export const ToldQuestion = Type.Object({
  id: Type.String(),
  answered: Type.Integer({ description: 'How many submissions have an answer to it' }),
  summary: SafeSummary,
})
export type ToldQuestion = Static<typeof ToldQuestion>

const seen = {
  total: Type.Integer({ description: 'How many submissions there were' }),
  firstDay: Type.String({ format: 'date', description: 'The one of the first submission' }),
  lastDay: Type.String({ format: 'date' }),
  takenAt: Type.String({ format: 'date-time', description: 'They are as they were then' }),
  questions: Type.Array(ToldQuestion),
}
const message = Type.Optional(
  Type.String({ maxLength: 10_000, description: 'What who publishes them wants to say before them' }),
)

/** The results of a form, for anybody. If the form says that it is a questionnaire, it says which answers are right. */
export const PublicResults = Type.Object({
  slug: Type.String(),
  form: WrittenForm,
  message,
  ...seen,
  quiz: Type.Optional(SafeQuiz),
})
export type PublicResults = Static<typeof PublicResults>

/** They were published, and not any more. */
export const RetiredResults = Type.Object({
  isRetired: Type.Literal(true),
  ...Type.Pick(Outline, ['language', 'title', 'responsible', 'contact', 'look']).properties,
})
export type RetiredResults = Static<typeof RetiredResults>

/** What can be told of the scores of a questionnaire. */
export const QuizPicture = Type.Object({
  told: SafeQuiz,
  complete: Type.Integer({ description: 'How many scores have nothing to be corrected' }),
  pending: Type.Integer({ description: 'How many have something. Then, the scores are not told' }),
})
export type QuizPicture = Static<typeof QuizPicture>

const quizParts = Type.Optional(
  Type.Array(QuizPart, { maxItems: 3, description: 'Of a questionnaire, what else is seen' }),
)

/** What there is to choose from. */
export const ResultsToPublish = Type.Object({
  form: WrittenForm,
  ...seen,
  quiz: Type.Optional(QuizPicture),
  chosen: Type.Optional(
    Type.Array(Type.String(), {
      description: 'The questions that were chosen the last time, if there was one',
    }),
  ),
  quizParts,
  message,
  isPublished: Type.Boolean({ description: 'Anybody can read them now' }),
  arrived: Type.Integer({
    description: 'The submissions that are not there, if they still have to be as they were the last time',
  }),
})
export type ResultsToPublish = Static<typeof ResultsToPublish>

/** What is seen of the results, by the identifiers of their questions. */
export const ChosenResults = Type.Object({
  questions: Type.Array(Type.String(), { maxItems: 1000 }),
  quizParts,
  message,
})
export type ChosenResults = Static<typeof ChosenResults>

/** How the results of a form are published, for who can see its submissions. */
export const PublicResultsState = Type.Object({
  isRetired: Type.Boolean(),
  takenAt: Type.String({ format: 'date-time' }),
  total: Type.Integer({ description: 'The submissions that they have' }),
  arrived: Type.Integer({ description: 'The ones that have arrived since then' }),
  canUpdate: Type.Boolean({
    description:
      'Enough submissions have changed: with fewer, with both results it would be known what they say',
  }),
  ...ChosenResults.properties,
})
export type PublicResultsState = Static<typeof PublicResultsState>
