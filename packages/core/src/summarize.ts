import type { Answers } from './answers.ts'
import { type Form, questionsOf } from './form.ts'
import { type Answer, type Question, typeOf } from './questions/index.ts'
import type { Summary } from './questions/summary.ts'

/** All that has been answered to a question, in all the versions of its form. */
export interface Gathered<From> {
  /** As it was the last time that it was in the form. */
  question: Question
  /** As it was before, if it was in more versions, from the last one to the first one. */
  before: Question[]
  /** It is not in the last version, or there it is answered in another way. */
  isGone: boolean
  given: { answer: Answer; from: From }[]
}

/** The answers with different ones cannot be counted together. */
const keyOf = (question: Question) =>
  [question.id, question.type, typeOf(question).measure?.(question)].join(' ')

/**
 * What there is to summarize: the questions of the last version, in their order and also the ones without answers, and then the
 * ones that are gone, if they have any. The versions go from the last one to the first one, by their number.
 */
export function gatherAnswers<From extends { version: number; answers: Answers }>(
  versions: Map<number, Form>,
  submissions: From[],
): Gathered<From>[] {
  const all = new Map<string, Gathered<From>>()
  const byVersion = new Map<number, Gathered<From>[]>()
  for (const [version, { pages }] of versions) {
    const isLast = byVersion.size === 0
    const own = questionsOf(pages).map((question) => {
      const key = keyOf(question)
      const known = all.get(key)
      if (known) known.before.push(question)
      const gathered = known ?? { question, before: [], isGone: !isLast, given: [] }
      all.set(key, gathered)
      return gathered
    })
    byVersion.set(version, own)
  }
  for (const from of submissions)
    for (const { question, given } of byVersion.get(from.version) ?? []) {
      const answer = from.answers[question.id]
      if (answer !== undefined) given.push({ answer, from })
    }
  return [...all.values()].filter(({ isGone, given }) => !isGone || given.length > 0)
}

/** What they say together. Nothing if nobody has answered. */
export function summaryOf({ question, before, given }: Gathered<unknown>): Summary | undefined {
  if (given.length === 0) return undefined
  const answers = given.map(({ answer }) => answer)
  return typeOf(question).summarize?.(answers, question, before) ?? { kind: 'texts' }
}

/** What people have written with their own words, and who. */
export const writtenIn = <From>({ question, given }: Gathered<From>): { text: string; from: From }[] =>
  given.flatMap(({ answer, from }) => {
    const text = typeOf(question).written?.(answer, question)
    return text === undefined ? [] : [{ text, from }]
  })
