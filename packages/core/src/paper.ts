import { deciderOf, isAlwaysIn, jumpsOf, outcomesOf, placeOf } from './branching.ts'
import { type Page, questionsOf } from './form.ts'
import type { Condition } from './questions/branches.ts'
import type { Question } from './questions/index.ts'
import type { Outcome } from './questions/type.ts'

// On paper all the form is seen at once, and nobody but who answers can skip what is not for them: what a screen does by itself
// has to be said. The questions are known by their number, that is the same one that is seen on a screen.

/** One of these answers, in a question that has already been answered. */
export interface Marked {
  question: Question
  number: number
  answers: Outcome[]
}

/** Where to go on. By its first question; and by the page, if it has none. */
export type Stop = { kind: 'question'; number: number } | { kind: 'page'; page: Page } | { kind: 'end' }

/** What is said when a page ends. */
export interface Direction {
  /** Only who has answered this. Nothing, if it is for all the others. */
  marked?: Marked
  to: Stop
}

/** What has to be answered before for something to be for somebody. Nothing, if it is for everybody. */
export function markedFor(pages: Page[], showIf: Condition | undefined): Marked | undefined {
  const questions = questionsOf(pages)
  const question = questions.find(({ id }) => id === showIf?.question)
  if (!question) return undefined
  const answers = outcomesOf(question).filter(({ id }) => showIf?.answers.includes(id))
  return answers.length > 0 ? { question, number: questions.indexOf(question) + 1, answers } : undefined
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
      const answers = outcomes.filter((outcome) => placeFor(outcome) === place).map(({ id }) => id)
      return { marked: markedFor(pages, { question: decider!.id, answers })!, to: stopAt(pages, place) }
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
