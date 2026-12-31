import {
  type Condition,
  deciderOf,
  type Form,
  jumpsOf,
  outcomesOf,
  type Page,
  type Part,
  type Question,
  questionsOf,
  reviewBranches,
  scaleOf,
  theEnd,
} from '@kaduforms/core'
import { messages } from '../messages.ts'
import { nameOf, nameOfPage } from './names.ts'
import { partAt } from './part-at.ts'

// How the conditions and the jumps are said to who writes the form.

const text = messages.edit.branches

export interface BranchProblem {
  what: string
  /** Of its condition, and not of where it goes. */
  isOfCondition: boolean
}

/** What is wrong with the conditions and the jumps, by the identifier of its part. What is only half done is not here. */
export function branchProblems(form: Form): ReadonlyMap<string, BranchProblem> {
  const problems = new Map<string, BranchProblem>()
  for (const { path, code } of reviewBranches(form)) {
    const { page, block, question, rest } = partAt(form, path)
    const { id } = (question ?? block ?? page)!
    if (code !== 'no-answers' && !problems.has(id))
      problems.set(id, {
        what: messages.publish.mistakes.ofBranches[code as keyof typeof messages.publish.mistakes.ofBranches],
        isOfCondition: rest === 'showIf',
      })
  }
  return problems
}

const nameOfQuestion = (part: Question) => nameOf({ kind: 'question', part })

/** The question that decides whether something appears, and the answers with which it does. Nothing, if it is half done. */
export function conditionOf(form: Form, { question: id, answers }: Condition) {
  const question = questionsOf(form.pages).find((each) => each.id === id)
  if (!question || answers.length === 0) return undefined
  const outcomes = outcomesOf(question)
  const places = answers.map((answer) => outcomes.findIndex((each) => each.id === answer))
  const [first = 0, last = 0] = [Math.min(...places), Math.max(...places)]
  const isRow = scaleOf(question) !== undefined && answers.length > 2 && last - first === answers.length - 1
  const labelAt = (place: number) => outcomes[place]?.label.trim() || messages.edit.untitled.option
  return {
    question: nameOfQuestion(question),
    // Several can be chosen: with one of these it is enough.
    verb: question.type === 'choices' ? text.has : text.is,
    answers: isRow ? text.fromTo(labelAt(first), labelAt(last)) : text.either(places.map(labelAt)),
  }
}

/** The questions of before that have a few answers to choose from, by their pages. */
export function sourcesFor({ pages }: Form, part: string): { page: Page; questions: Question[] }[] {
  const sources: { page: Page; questions: Question[] }[] = []
  for (const page of pages) {
    if (page.id === part) return sources
    const questions: Question[] = []
    sources.push({ page, questions })
    for (const block of page.blocks) {
      if (block.id === part) return sources
      for (const question of block.questions) {
        if (question.id === part) return sources
        if (outcomesOf(question).length > 0) questions.push(question)
      }
    }
  }
  return sources
}

/** What appears with an answer. */
export function shownBy({ pages }: Form, question: string, answer: string): { id: string; name: string }[] {
  const depends = ({ showIf }: Part) => showIf?.question === question && showIf.answers.includes(answer)
  return pages.flatMap((page) => [
    ...(depends(page) ? [{ id: page.id, name: nameOfPage(page) }] : []),
    ...page.blocks.flatMap((block) => [
      ...(depends(block) ? [{ id: block.id, name: nameOf({ kind: 'block', part: block }) }] : []),
      ...block.questions.filter(depends).map((each) => ({ id: each.id, name: nameOfQuestion(each) })),
    ]),
  ])
}

/** A page with its number, as it is on the left. */
export function targetName({ pages }: Form, target: string): string {
  if (target === theEnd) return text.end
  const index = pages.findIndex(({ id }) => id === target)
  return index < 0 ? text.noPage : messages.edit.properties.pageNumber(index + 1, nameOfPage(pages[index]!))
}

export interface Routes {
  /** The question that decides. Nothing, if it is always the same. */
  decider?: { id: string; name: string }
  /** With which answers it goes to each place. */
  jumps: { id: string; answer: string; to: string }[]
  /** With the rest of the answers. */
  otherwise: string
}

/** Where a page goes. Nothing, if it always goes to the next one. */
export function routesOf(form: Form, page: Page): Routes | undefined {
  const decider = deciderOf(page)
  if (!decider && page.goTo === undefined) return undefined
  const next = form.pages[form.pages.indexOf(page) + 1]?.id ?? theEnd
  const otherwise = targetName(form, page.goTo ?? next)
  if (!decider) return { jumps: [], otherwise }
  const jumps = jumpsOf(decider)
  return {
    decider: { id: decider.id, name: nameOfQuestion(decider) },
    jumps: outcomesOf(decider)
      .filter(({ id }) => jumps.has(id))
      .map(({ id, label }) => ({
        id,
        answer: label.trim() || messages.edit.untitled.option,
        to: targetName(form, jumps.get(id)!),
      })),
    otherwise,
  }
}
