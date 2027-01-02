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

/** To look only at the submissions that answer a question with any of these, by their identifiers. */
export interface Only {
  question: string
  answers: string[]
}

/**
 * Which ones of those questions a submission answers with something else, or does not answer. What is measured in another way is
 * another question, as when it is summarized.
 */
export function missesOf(versions: Map<number, Form>, only: Only[]) {
  const [last] = versions.values()
  const now = new Map(last && questionsOf(last.pages).map((question) => [question.id, keyOf(question)]))
  const byVersion = new Map(
    [...versions].map(([version, { pages }]) => {
      const own = questionsOf(pages).filter((question) => now.get(question.id) === keyOf(question))
      return [version, only.map((each) => ({ ...each, asked: own.find(({ id }) => id === each.question) }))]
    }),
  )
  return ({ version, answers: given }: { version: number; answers: Answers }): string[] =>
    (byVersion.get(version) ?? [])
      .filter(({ question, answers, asked }) => {
        const answer = given[question]
        const said = asked && answer !== undefined && typeOf(asked).outcomes?.of(answer)
        return !said || !said.some((each) => answers.includes(each))
      })
      .map(({ question }) => question)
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
