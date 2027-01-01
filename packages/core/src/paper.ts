import { deciderOf, isAlwaysIn, jumpsOf, mistakeIn, outcomesOf, placeOf } from './branching.ts'
import { type Page, questionsOf } from './form.ts'
import { checksOf, type Condition, isAnyEnough } from './questions/branches.ts'
import type { Question } from './questions/index.ts'
import { type Option, placeAtTheEnd } from './questions/options.ts'
import type { Outcome } from './questions/type.ts'

// On paper all the form is seen at once, and nobody but who answers can skip what is not for them: what a screen does by itself
// has to be said. The questions are known by their number, that is the same one that is seen on a screen.

/** What has been answered to a question of before: one of these answers, between these limits, or whether there is one. */
export interface Needed {
  question: Question
  number: number
  answers?: Outcome[]
  min?: number | string
  max?: number | string
  answered?: boolean
}

/** Several ones, and whether one of them is enough. */
export interface AllNeeded {
  needed: Needed[]
  isAnyEnough: boolean
}

/** Where to go on. By its first question; and by the page, if it has none. */
export type Stop = { kind: 'question'; number: number } | { kind: 'page'; page: Page } | { kind: 'end' }

/** What is said when a page ends. */
export interface Direction {
  /** Only who has answered this. Nothing, if it is for all the others. */
  marked?: Needed
  to: Stop
}

/** What has to be answered before for something to be for somebody. Nothing, if it is for everybody. */
export function neededFor(pages: Page[], showIf: Condition | undefined): AllNeeded | undefined {
  const questions = questionsOf(pages)
  const needed = checksOf(showIf).flatMap((check): Needed[] => {
    const { question: id, answers, ...rest } = check
    const question = questions.find((each) => each.id === id)
    if (!question || mistakeIn(check, question)) return []
    return [
      {
        question,
        number: questions.indexOf(question) + 1,
        ...rest,
        ...(answers && { answers: outcomesOf(question).filter((each) => answers.includes(each.id)) }),
      },
    ]
  })
  return needed.length > 0 ? { needed, isAnyEnough: isAnyEnough(showIf) } : undefined
}

/** Some of the options of a question, and what has to be answered before to choose them: nothing, if they are for everybody. */
export interface Offered {
  needed?: Needed
  options: Option[]
}

/** The options of a question, together the ones that are chosen with the same answers to another one. */
export function offeredFor(
  pages: Page[],
  question: Extract<Question, { type: 'choice' | 'choices' }>,
): Offered[] {
  const { options, optionsBy } = question
  const some = new Map<string, Offered>()
  const always: Option[] = []
  for (const option of options) {
    const { onlyWith } = option
    const needed =
      optionsBy !== undefined && onlyWith
        ? neededFor(pages, { question: optionsBy, answers: onlyWith })?.needed[0]
        : undefined
    if (!needed) {
      always.push(option)
      continue
    }
    const key = needed.answers?.map(({ id }) => id).join(' ') ?? ''
    some.set(key, { needed, options: [...(some.get(key)?.options ?? []), option] })
  }
  // «Other» and «none of the above» go below all the others, that are the ones they speak of.
  const first = always.filter((option) => placeAtTheEnd(option) === 0)
  const last = always.filter((option) => placeAtTheEnd(option) > 0)
  return [{ options: first }, ...some.values(), { options: last }].filter((each) => each.options.length > 0)
}

/** Where who has finished a page goes on, if it is not in the next one. What nobody would do is not said. */
export function directionsOf(pages: Page[], page: Page): Direction[] {
  const next = pages.indexOf(page) + 1
  const placeAfter = (target: string | undefined) => Math.max(placeOf(pages, target), next)
  const others = placeAfter(page.goTo)
  const decider = deciderOf(page)
  const jumps = decider ? jumpsOf(decider) : new Map<string, string>()
  const placeFor = ({ id }: Outcome) => (jumps.has(id) ? placeAfter(jumps.get(id)) : others)
  const outcomes = decider ? outcomesOf(decider) : []
  const directions = [...new Set(outcomes.map(placeFor))]
    .filter((place) => place !== others)
    .map((place): Direction => {
      const answers = outcomes.filter((outcome) => placeFor(outcome) === place)
      const number = questionsOf(pages).indexOf(decider!) + 1
      return { marked: { question: decider!, number, answers }, to: stopAt(pages, place) }
    })
  const isDecided =
    decider?.required === true &&
    isAlwaysIn(page, decider) &&
    outcomes.every((outcome) => placeFor(outcome) !== others)
  return others === next || isDecided ? directions : [...directions, { to: stopAt(pages, others) }]
}

/** Where who does not have to answer a page goes on. */
export const stopAfter = (pages: Page[], page: Page): Stop => stopAt(pages, pages.indexOf(page) + 1)

function stopAt(pages: Page[], place: number): Stop {
  const page = pages[place]
  if (!page) return { kind: 'end' }
  const [first] = questionsOf([page])
  return first ? { kind: 'question', number: questionsOf(pages).indexOf(first) + 1 } : { kind: 'page', page }
}
