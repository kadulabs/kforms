import { Outline, SafeSummary } from '@kforms/core'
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

/** The results of a form, for anybody. */
export const PublicResults = Type.Object({
  slug: Type.String(),
  form: WrittenForm,
  message,
  ...seen,
})
export type PublicResults = Static<typeof PublicResults>

/** They were published, and not any more. */
export const RetiredResults = Type.Object({
  isRetired: Type.Literal(true),
  ...Type.Pick(Outline, ['language', 'title', 'responsible', 'contact', 'look']).properties,
})
export type RetiredResults = Static<typeof RetiredResults>

/** What there is to choose from. */
export const ResultsToPublish = Type.Object({
  form: WrittenForm,
  ...seen,
  chosen: Type.Optional(
    Type.Array(Type.String(), {
      description: 'The questions that were chosen the last time, if there was one',
    }),
  ),
  message,
  isPublished: Type.Boolean({ description: 'Anybody can read them now' }),
  arrived: Type.Integer({
    description: 'The submissions that are not there, if they still have to be as they were the last time',
  }),
})
export type ResultsToPublish = Static<typeof ResultsToPublish>

/** What is seen of the results, by the identifiers of their questions. */
export const ChosenResults = Type.Object({
  questions: Type.Array(Type.String(), { minItems: 1, maxItems: 1000 }),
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
