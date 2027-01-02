import { type Static, Type } from 'typebox'
import type { Form } from './form.ts'
import { type Question, typeOf } from './questions/index.ts'
import { countOf, fitsIn, stepsFrom, summarizeNumbers, tidy } from './questions/summary.ts'
import { correctorOf, gistOf, pointsOf, rounded, scoredIn } from './quiz.ts'
import type { Score, Verdict } from './score.ts'
import type { Gathered } from './summarize.ts'

// What all the scores of a questionnaire say together, and never whose each one is.

const Count = Type.Integer({ minimum: 0 })

/** The scores that are complete. */
export const ScoreSummary = Type.Object({
  most: Type.Number({ description: 'The most that somebody can have' }),
  isShare: Type.Optional(
    Type.Boolean({
      description: 'They are percentages, because not everybody has been asked for the same points',
    }),
  ),
  average: Type.Number(),
  median: Type.Number(),
  min: Type.Number(),
  max: Type.Number(),
  groups: Type.Array(Type.Object({ from: Type.Number(), to: Type.Number(), count: Count }), {
    description: 'From zero to the most, also the ones without any',
  }),
})
export type ScoreSummary = Static<typeof ScoreSummary>

/** Nothing if none is complete: one with something still to be corrected would be another one tomorrow. */
export function summarizeScores(scores: Score[]): ScoreSummary | undefined {
  const { most, isShare, complete } = measureScores(scores)
  if (most === undefined) return undefined
  const values = complete.map(({ value }) => value)
  const { average, median, min, max } = summarizeNumbers(values)
  const step = stepsFrom(most).find((each) => fitsIn(each, 0, most))!
  const placeOf = (value: number) => Math.floor(tidy(value / step))
  const counts = countOf(values.map(placeOf))
  return {
    most,
    ...(isShare && { isShare }),
    average,
    median,
    min,
    max,
    groups: Array.from({ length: placeOf(most) + 1 }, (_, place) => ({
      from: tidy(place * step),
      // With two decimals, as the points.
      to: Math.min(tidy((place + 1) * step - 0.01), most),
      count: counts.get(place) ?? 0,
    })),
  }
}

/** The ones that are complete, all measured in the same way: as they are, or as percentages if not all are out of the same. */
export function measureScores<Of extends Score>(scores: Of[]) {
  const complete = scores.filter(({ of, pending }) => of > 0 && !pending)
  const [first, ...others] = new Set(complete.map(({ of }) => of))
  const isShare = others.length > 0
  return {
    most: isShare ? 100 : first,
    isShare,
    complete: complete.map((score) => ({
      score,
      value: isShare ? rounded((score.points / score.of) * 100) : score.points,
    })),
  }
}

/** How many people have a question right. */
export const Hits = Type.Object({
  id: Type.String(),
  label: Type.String(),
  isGone: Type.Optional(Type.Boolean({ description: 'It is no longer worth points in the last version' })),
  right: Count,
  partly: Count,
  wrong: Count,
  blank: Type.Integer({ minimum: 0, description: 'The ones that saw it and did not answer it' }),
  pending: Type.Integer({
    minimum: 0,
    description: 'The ones that are still to be corrected, and do not count',
  }),
})
export type Hits = Static<typeof Hits>

/** Of each question with points. The versions go from the last one to the first one. */
export function countHits(versions: Form[], scores: Score[]): Hits[] {
  const all = new Map<string, Hits>()
  for (const [index, form] of versions.entries())
    for (const { id, label } of scoredIn(form))
      if (!all.has(id))
        all.set(id, {
          id,
          label,
          ...(index > 0 && { isGone: true }),
          right: 0,
          partly: 0,
          wrong: 0,
          blank: 0,
          pending: 0,
        })
  for (const { id, verdict } of scores.flatMap(({ questions = [] }) => questions)) all.get(id)![verdict] += 1
  return [...all.values()].filter((hits) => !hits.isGone || hitsOf(hits) > 0)
}
export const hitsOf = (hits: Record<Exclude<Verdict, 'pending'>, number>) =>
  hits.right + hits.partly + hits.wrong + hits.blank

/** What people have answered to a question that is corrected by itself, if it does not have options. */
export const SaidAnswers = Type.Object({
  options: Type.Array(
    Type.Object({
      id: Type.String(),
      label: Type.String({ description: 'As more people write it' }),
      count: Count,
      isRight: Type.Optional(Type.Boolean()),
    }),
    { description: 'The ones that more people say. First, the ones that are right' },
  ),
  others: Type.Integer({ minimum: 0, description: 'How many different ones there are besides these' }),
})
export type SaidAnswers = Static<typeof SaidAnswers>

const mostSaid = 8

/** The ones that say the same are counted together. */
export function saidIn({ question, given }: Gathered<unknown>): SaidAnswers | undefined {
  const isSaid = question.type === 'text' || question.type === 'number'
  if (!isSaid || pointsOf(question) === 0 || correctorOf(question) !== 'itself') return undefined
  const found = new Map<string, string[]>()
  for (const { answer } of given) {
    const gist = gistOf(question, answer)
    const ways = found.get(gist) ?? []
    ways.push(`${answer as string | number}`)
    found.set(gist, ways)
  }
  const all = [...found]
    .map(([id, ways]) => ({
      id,
      label: commonest(ways),
      count: ways.length,
      ...(isRight(question, ways[0]!) && { isRight: true }),
    }))
    .toSorted((a, b) => b.count - a.count || Number(b.isRight ?? false) - Number(a.isRight ?? false))
  const seen = all.slice(0, mostSaid)
  return {
    options: [...seen.filter((each) => each.isRight), ...seen.filter((each) => !each.isRight)],
    others: all.length - seen.length,
  }
}
const isRight = (question: Question, answer: string) =>
  typeOf(question).scoring!.share(question.type === 'number' ? Number(answer) : answer, question) === 1

/** If there are as many of each, the shortest one, that has no signs around it. */
export const commonest = (ways: string[]): string =>
  [...countOf(ways)].toSorted(([a, some], [b, others]) => others - some || a.length - b.length)[0]![0]
