import { Hits, SaidAnswers, ScoreSummary, Summary, usualStates } from '@kaduforms/core'
import { Type, type Static } from 'typebox'
import { WrittenForm } from './written-form.ts'

const Written = Type.Object({
  number: Type.String({ description: 'The one of its submission' }),
  submittedAt: Type.String({ format: 'date-time' }),
  text: Type.String(),
})

export const QuestionResults = Type.Object({
  id: Type.String(),
  label: Type.String({ description: 'As it was the last time that it was in the form' }),
  isGone: Type.Optional(
    Type.Boolean({ description: 'It is not in the last version, or there it is answered in another way' }),
  ),
  answered: Type.Integer({ description: 'How many submissions have an answer to it' }),
  summary: Type.Optional(Summary),
  said: Type.Optional(SaidAnswers),
  left: Type.Optional(
    Type.Record(Type.String(), Type.Integer(), {
      description: 'How many places are left in each option that has a limit',
    }),
  ),
  written: Type.Optional(
    Type.Object(
      { total: Type.Integer(), latest: Type.Array(Written) },
      { description: 'What people have written with their own words' },
    ),
  ),
})
export type QuestionResults = Static<typeof QuestionResults>

/** Of the ones that are of a questionnaire. */
export const QuizResults = Type.Object({
  scores: Type.Optional(ScoreSummary),
  complete: Type.Integer({ description: 'How many scores have nothing to be corrected' }),
  pending: Type.Integer({ description: 'How many have something, and do not count yet' }),
  hits: Type.Array(Hits),
})
export type QuizResults = Static<typeof QuizResults>

type SummaryOf<Kind extends Summary['kind']> = Extract<Summary, { kind: Kind }>

/** How a form goes. */
export const Progress = Type.Object({
  arrivals: Type.Unsafe<SummaryOf<'days'>>({
    ...Summary,
    description:
      'The days on which they arrived. If they are requests, also until the last one on which one was resolved',
  }),
  requests: Type.Optional(
    Type.Object(
      {
        states: Type.Array(
          Type.Object({
            id: Type.String(),
            kind: Type.Enum([...usualStates]),
            label: Type.Optional(Type.String({ description: 'The name that the form gives it' })),
            count: Type.Integer(),
          }),
          { description: 'Only the ones in which there is some' },
        ),
        toReview: Type.Integer({ description: 'How many wait for who reviews them' }),
        waiting: Type.Optional(
          Type.Integer({ description: 'For how many days of work the one that has waited the most does' }),
        ),
        resolved: Type.Optional(
          Type.Object({
            total: Type.Integer({ description: 'How many are accepted or denied' }),
            groups: Type.Array(Type.Integer(), { description: 'How many in each group of `arrivals`' }),
            days: Type.Unsafe<SummaryOf<'numbers'>>({
              ...Summary,
              description: 'How many days of work they took since they arrived',
            }),
          }),
        ),
      },
      { description: 'Only if they are requests' },
    ),
  ),
})
export type Progress = Static<typeof Progress>

/** What all the submissions of a form say together. */
export const Results = Type.Object({
  total: Type.Integer(),
  first: Type.Optional(Type.String({ format: 'date-time' })),
  last: Type.Optional(Type.String({ format: 'date-time' })),
  usualSeconds: Type.Optional(
    Type.Number({ description: 'How long half of the people take, or less. Not with only one' }),
  ),
  form: Type.Optional(WrittenForm),
  quiz: Type.Optional(QuizResults),
  progress: Type.Optional(Progress),
  questions: Type.Array(QuestionResults, {
    description: 'The ones of the last version, and then the ones that are gone, if somebody answered them',
  }),
})
export type Results = Static<typeof Results>

/** All that people have written in a question, the last ones first. */
export const WrittenAnswers = Type.Object({
  label: Type.String(),
  answers: Type.Array(Written),
  total: Type.Integer(),
  page: Type.Integer({ description: 'The last one, if the one that was asked for does not exist' }),
  pageSize: Type.Integer(),
})
export type WrittenAnswers = Static<typeof WrittenAnswers>
