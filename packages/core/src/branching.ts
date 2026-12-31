import { checkAnswer } from './answers.ts'
import type { Form, Page } from './form.ts'
import { questionsOf } from './form.ts'
import { type Condition, theEnd } from './questions/branches.ts'
import { type Question, typeOf } from './questions/index.ts'

// Not everybody sees the same form: something can appear only with an answer to a question of before, and a page can go on to
// one that is not the next one.

/** The answers of a question that can decide what is seen later. None, if it cannot. */
export const outcomesOf = (question: Question) => typeOf(question).outcomes?.all(question) ?? []

/** Whether each of its answers can go to another page. If there can be several at once, it would not be known to which one. */
export const canJump = (question: Question): boolean => 'goTo' in typeOf(question).schema.properties

/** Whether not everybody sees the same pages and questions. */
export const isBranched = ({ pages }: Form): boolean =>
  pages.some(
    ({ showIf, goTo, blocks }) =>
      showIf || goTo || blocks.some((block) => block.showIf || block.questions.some((each) => each.showIf)),
  ) || questionsOf(pages).some(isDecider)

/** The question of a page whose answer says where to go after it. */
export const deciderOf = (page: Page): Question | undefined => questionsOf([page]).find(isDecider)
export const isDecider = (question: Question) => jumpsOf(question).size > 0
/** Whether everybody who sees its page sees it. */
export const isAlwaysIn = (page: Page, question: Question): boolean =>
  !question.showIf && !page.blocks.some(({ showIf, questions }) => showIf && questions.includes(question))
/** Where each one of its answers goes. */
export const jumpsOf = (question: Question) =>
  new Map(Object.entries(('goTo' in question && question.goTo) || {}))

/**
 * The form with only what somebody who has answered this sees. What is not right in a draft is as if it was not there.
 */
export const seenWith = (form: Form, values: Record<string, unknown>): Form => ({
  ...form,
  pages: walk(form, values).pages,
})

/**
 * The pages that somebody goes through, by their identifiers. While they answer the `current` one, or the ones after it, some
 * are not known yet: there is a blank where they would go.
 */
export const routeOf = (form: Form, values: Record<string, unknown>, current?: string) =>
  walk(form, values, current).route

/** Nothing, if it depends on what is not answered yet. */
type Seen = boolean | undefined
const both = (one: Seen, other: Seen): Seen =>
  one === false || other === false ? false : one === undefined || other === undefined ? undefined : true

/** From the first question to the last one, because each thing only depends on what goes before. */
function walk(form: Form, values: Record<string, unknown>, current?: string) {
  /** The ones of the questions that there have been. The ones that are not seen have none. */
  const outcomes = new Map<string, string[] | undefined>()
  const holds = ({ showIf }: { showIf?: Condition | undefined }): Seen => {
    if (!showIf || !outcomes.has(showIf.question) || showIf.answers.length === 0) return true
    const found = outcomes.get(showIf.question)
    return found && showIf.answers.some((answer) => found.includes(answer))
  }
  const pages: Page[] = []
  const route: (string | undefined)[] = []
  const addUnknown = () => {
    if (route.length === 0 || route.at(-1) !== undefined) route.push(undefined)
  }
  /** What is blank before the current page is already decided. */
  let isAhead = false
  /** The place of the next page. Nothing, if it is not known. */
  let next: number | undefined = 0
  for (const [index, page] of form.pages.entries()) {
    isAhead ||= page.id === current
    const isPageSeen = both(next === undefined ? undefined : index >= next, holds(page))
    let target: string | undefined = page.goTo
    let isTargetKnown = true
    const lookAt = (question: Question, isBlockSeen: Seen) => {
      const isSeen = both(isBlockSeen, holds(question))
      const unanswered = isAhead ? undefined : []
      const chosen = isSeen === false ? [] : isSeen ? (chosenIn(question, values) ?? unanswered) : undefined
      if (outcomesOf(question).length > 0) outcomes.set(question.id, chosen)
      if (isDecider(question) && isSeen !== false) {
        isTargetKnown = chosen !== undefined
        target = jumpsOf(question).get(chosen?.[0] ?? '') ?? target
      }
      return isSeen
    }
    const looked = page.blocks.map((block) => {
      const isBlockSeen = both(isPageSeen, holds(block))
      const questions = block.questions.map((question) => [question, lookAt(question, isBlockSeen)] as const)
      const seen = questions.filter(([, isSeen]) => isSeen).map(([question]) => question)
      // Without what it had there is nothing to do in it.
      return {
        block: { ...block, questions: seen },
        isSeen: questions.length === 0 ? isBlockSeen : anyOf(questions.map(([, isSeen]) => isSeen)),
      }
    })
    const isSeen = looked.length === 0 ? isPageSeen : anyOf(looked.map((each) => each.isSeen))
    if (isSeen === false) continue
    if (isSeen) {
      route.push(page.id)
      pages.push({ ...page, blocks: looked.filter((each) => each.isSeen).map(({ block }) => block) })
    } else addUnknown()
    if (!isTargetKnown || (!isSeen && target !== undefined)) {
      next = undefined
      addUnknown()
      continue
    }
    const place = placeOf(form.pages, target)
    if (place > index) next = place
  }
  return { pages, route }
}

/** One that is seen is enough. */
const anyOf = (all: Seen[]): Seen => all.includes(true) || (all.includes(undefined) ? undefined : false)

/** What is answered to a question. Nothing, if it is blank or it is not right. */
function chosenIn(question: Question, values: Record<string, unknown>): string[] | undefined {
  const { answer } = checkAnswer(
    question,
    Object.hasOwn(values, question.id) ? values[question.id] : undefined,
  )
  return answer === undefined ? undefined : typeOf(question).outcomes?.of(answer)
}

/** Below 0, if there is no such page. After the last one, for the end. */
export const placeOf = (pages: Page[], target: string | undefined) =>
  target === theEnd ? pages.length : pages.findIndex(({ id }) => id === target)
