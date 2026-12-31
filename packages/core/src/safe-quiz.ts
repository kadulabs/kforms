import { type Static, Type } from 'typebox'
import type { Question } from './questions/index.ts'
import {
  Amount,
  enoughToPublish,
  fewest,
  hideFew,
  isUntold,
  type SafeSummary,
  safeSummaryOf,
} from './safe-summary.ts'
import { type Hits, hitsOf, ScoreSummary } from './summarize-quiz.ts'

// What can be told to anybody of the scores of a questionnaire, so that nobody can find out which one a person has.

/** With fewer, each score would be almost the one of somebody. */
export const enoughForScores = 10

/** What there is to choose, besides the questions: the scores, how many people have each question right, and which one is right. */
export const QuizPart = Type.Enum(['scores', 'hits', 'right'])
export type QuizPart = Static<typeof QuizPart>

export const SafeScores = Type.Object({
  ...Type.Pick(ScoreSummary, ['most', 'isShare', 'median']).properties,
  average: Type.Optional(Type.Number()),
  complete: Type.Integer({ description: 'How many there are' }),
  groups: Type.Array(
    Type.Object({ from: Type.Optional(Type.Number()), to: Type.Optional(Type.Number()), count: Amount }),
    { description: 'If one of the ends puts together several, it does not say where it begins, or ends' },
  ),
})
export type SafeScores = Static<typeof SafeScores>

export const SafeHits = Type.Object({
  id: Type.String(),
  label: Type.String(),
  answered: Type.Integer({ description: 'How many people have seen it' }),
  right: Amount,
})
export type SafeHits = Static<typeof SafeHits>

export const SafeQuiz = Type.Object({
  scores: Type.Optional(SafeScores),
  hits: Type.Optional(Type.Array(SafeHits)),
})
export type SafeQuiz = Static<typeof SafeQuiz>

/** Nothing while a score is not finished, if there are few, or if almost all of them are the same. */
export function safeScoresOf(
  scores: ScoreSummary | undefined,
  { complete, pending }: { complete: number; pending: number },
): SafeScores | undefined {
  if (!scores || pending > 0 || complete < enoughForScores) return undefined
  const { most, isShare, median } = scores
  const safe = safeSummaryOf({ kind: 'numbers', ...scores }, complete)
  if (safe?.kind !== 'numbers' || safe.groups.length === 0) return undefined
  const { average, groups } = safe
  return {
    most,
    ...(isShare && { isShare }),
    ...(average !== undefined && { average }),
    median,
    complete,
    groups,
  }
}

/** Of a question, if there are enough and nothing of it is still to be corrected. `summary` is what is told of its answers. */
export function safeHitsOf(
  hits: Hits,
  question: Question,
  summary: SafeSummary | undefined,
): SafeHits | undefined {
  const { id, label, pending, right } = hits
  const answered = hitsOf(hits)
  if (pending > 0 || answered < enoughToPublish) return undefined
  const [told] = hideFew([right, answered - right])
  const isSafe = isUntold(told!) || !summary || !says(summary, question, right)
  return { id, label, answered, right: isSafe ? told! : 'kept' }
}

/** Whether something that is not told of its answers could be found out if it is said how many are right. */
function says(summary: SafeSummary, question: Question, right: number): boolean {
  switch (summary.kind) {
    case 'options': {
      // If each person chooses several, it is not known how many have chosen only the ones that are right.
      if (summary.isSeveral) return false
      const key = 'answerKey' in question ? question.answerKey : undefined
      const all = key && 'right' in key && Array.isArray(key.right) ? key.right : []
      return summary.options.some(({ id, count }) => isUntold(count) && all.includes(id))
    }
    case 'numbers':
    case 'days':
      // In the group of the right one there would be one or two people more.
      return summary.groups.some(({ count }) => !isUntold(count) && count > right && count - right < fewest)
    default:
      return false
  }
}
