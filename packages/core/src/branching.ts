import { checkAnswer } from './answers.ts'
import { type Around, calculate } from './calculation/calculate.ts'
import { withRowResults } from './calculation/rows.ts'
import type { Form, Page } from './form.ts'
import { questionsOf } from './form.ts'
import {
  type Check,
  checksOf,
  type Condition,
  isAnyEnough,
  requiredIfOf,
  theEnd,
} from './questions/branches.ts'
import { calculationOf } from './questions/calculation.ts'
import { type Answer, type Question, typeOf } from './questions/index.ts'
import { hasOptions, offeredWith } from './questions/options.ts'
import { isFromToday, placeOfLimit, typeOfLimits, withLimits } from './questions/limits.ts'
import type { Mistake } from './questions/type.ts'

// Not everybody sees the same form: something can appear only with an answer to a question of before, a page can go on to one
// that is not the next one, and the limit of an answer can be another one.

/** The answers of a question that can decide what is seen later. None, if it cannot. */
export const outcomesOf = (question: Question) => typeOf(question).outcomes?.all(question) ?? []

/** Whether its answers go one after another, as the amounts and the days do. */
export const isOrdered = (question: Question): boolean =>
  ['number', 'day', 'time'].includes(typeOf(question).kind ?? '')

/** Why it cannot be known whether a check is true, or why it never is. */
export function mistakeIn(check: Check, question: Question): Pick<Mistake, 'code' | 'detail'> | undefined {
  const { answers, min, max, answered } = check
  if (answered !== undefined) return undefined
  if (answers) {
    const outcomes = outcomesOf(question)
    const unknown = answers.find((answer) => !outcomes.some(({ id }) => id === answer))
    if (unknown !== undefined) return { code: 'unknown-answer', detail: unknown }
  }
  const limits = [min, max].filter((limit) => limit !== undefined)
  if (!answers?.length && limits.length === 0) return { code: 'no-answers' }
  const wrong = limits.find((limit) => !isLimitOf(question, limit))
  if (wrong !== undefined) return { code: 'unknown-answer', detail: `${wrong}` }
  const { min: least, max: most } = question as { min?: unknown; max?: unknown }
  const isNever = isOver(min, max) || isOver(min, most) || isOver(least, max)
  return isNever ? { code: 'never-true' } : undefined
}

const isOver = (from: unknown, to: unknown): boolean =>
  typeof from === typeof to && from !== undefined && (from as number | string) > (to as number | string)

/** Whether it is what would be answered, without its own limits. */
function isLimitOf(question: Question, limit: number | string): boolean {
  if (!isOrdered(question)) return false
  const {
    min: _min,
    max: _max,
    calculation: _calculation,
    ...loose
  } = question as Question & { min?: unknown; max?: unknown; calculation?: unknown }
  return checkAnswer({ ...loose, decimals: 6 } as Question, limit).answer === limit
}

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
 * The form with only what somebody who has answered this sees, with the limits that their answers put to others, with what they
 * have to answer, and with what is calculated. What is not right in a draft is as if it was not there.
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

/** What somebody has sent, with the version of the form that they answered. */
export interface Sent {
  form: Form
  answers: Record<string, unknown>
}

/**
 * What the unit fills in of a submission, as `seenWith` gives what is answered. What was sent is as it arrived: it is not checked
 * again, nor calculated.
 */
export const teamWith = (form: Form, sent: Sent, values: Record<string, unknown>): Page | undefined =>
  form.team && knownWith(form, sent, values).team

/** The same, and whether what depends on any of the answers is so. For who cannot read one yet, it is not answered. */
export function knownWith(form: Form, sent: Sent, values: Record<string, unknown>) {
  const passed: Passed = new Map()
  // The ones that were not there when it was sent are not answered.
  for (const question of questionsOf(form.pages)) passed.set(question.id, { question, given: {} })
  for (const question of questionsOf(sent.form.pages)) {
    const answer = valueIn(sent.answers, question)
    passed.set(question.id, { question, given: answer === undefined ? {} : { answer } })
  }
  const team = form.team && walk({ ...form, pages: [form.team] }, values, undefined, passed).pages[0]
  return {
    team,
    isSo: (condition: Condition, isHidden: (question: Question) => boolean = () => false): boolean => {
      const known: Passed = new Map(
        [...passed].map(([id, { question, given }]) => [
          id,
          { question, given: isHidden(question) ? {} : given },
        ]),
      )
      return isTrueWith(known, condition, true) === true
    },
  }
}

/** Nothing, if it depends on what is not answered yet. */
type Seen = boolean | undefined
const both = (one: Seen, other: Seen): Seen =>
  one === false || other === false ? false : one === undefined || other === undefined ? undefined : true

/** The questions that there have been, with what is known of them. The ones that are not seen have no answer. */
type Passed = Map<string, { question: Question; given: Given | undefined }>

/** `usually`, when there is nothing to check. */
function isTrueWith(passed: Passed, condition: Condition | undefined, usually: boolean): Seen {
  const checks = checksOf(condition).flatMap((check): Seen[] => {
    const source = passed.get(check.question)
    if (!source || mistakeIn(check, source.question)) return []
    return [source.given && isTrue(check, source.question, source.given)]
  })
  if (checks.length === 0) return usually
  return isAnyEnough(condition) ? anyOf(checks) : checks.reduce(both, true)
}

/** From the first question to the last one, because each thing only depends on what goes before. */
function walk(form: Form, values: Record<string, unknown>, current?: string, passed: Passed = new Map()) {
  const holds = (condition: Condition | undefined, usually: boolean) => isTrueWith(passed, condition, usually)
  /** With only the options that can be chosen, and whether there is any. In a draft the other question can be wrong. */
  const offeredIn = (question: Question): { offered: Question; isAny: Seen } => {
    const source = 'optionsBy' in question && question.optionsBy && passed.get(question.optionsBy)
    if (!source || outcomesOf(source.question).length === 0) return { offered: question, isAny: true }
    const { question: other, given } = source
    const offered = offeredWith(question, given ? chosenIn(other, given) : [])
    return { offered, isAny: hasOptions(offered) || (given ? !hasOptions(question) : undefined) }
  }
  const around: Around = {
    find(id) {
      const source = passed.get(id)
      return source && { question: source.question, answer: source.given?.answer }
    },
    language: form.language,
  }
  const withResult = (question: Question): Question => {
    if (question.type === 'table') return withRowResults(question, valueIn(values, question), around)
    const calculation = calculationOf(question)
    if (!calculation) return question
    const { value, needsDay } = calculate(calculation.formula, question, {
      ...around,
      today: calculation.today,
    })
    const result = value === undefined ? {} : { answer: value }
    return { ...question, calculation: { ...calculation, ...(!needsDay && { result }) } } as Question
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
    const isPageSeen = both(next === undefined ? undefined : index >= next, holds(page.showIf, true))
    let target: string | undefined = page.goTo
    let isTargetKnown = true
    const lookAt = (written: Question, isBlockSeen: Seen): [Question, Seen] => {
      const isRequired = holds(requiredIfOf(written), false)
      const question = withLimits(isRequired ? { ...written, required: true } : written, (limit) => {
        // It has to be known which day it is: see `onDay`.
        if (isFromToday(limit)) return undefined
        const source = passed.get(limit.question)
        return source?.question.type === typeOfLimits(written.type)
          ? placeOfLimit(limit, source.given?.answer)
          : undefined
      })
      const { offered, isAny } = offeredIn(withResult(question))
      const isSeen = both(both(isBlockSeen, holds(question.showIf, true)), isAny)
      const unanswered = isAhead ? undefined : {}
      const given = isSeen === false ? {} : isSeen ? (givenTo(offered, values) ?? unanswered) : undefined
      // What depends on one of its options does it also when it is not offered.
      passed.set(question.id, { question: calculationOf(question) ? offered : question, given })
      if (isDecider(question) && isSeen !== false) {
        isTargetKnown = given !== undefined
        target = jumpsOf(question).get(given ? (chosenIn(question, given)[0] ?? '') : '') ?? target
      }
      return [offered, isSeen]
    }
    const looked = page.blocks.map((block) => {
      const isBlockSeen = both(isPageSeen, holds(block.showIf, true))
      const questions = block.questions.map((question) => lookAt(question, isBlockSeen))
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

/** What somebody has answered to a question. Without an answer, it is known that there is none. */
interface Given {
  answer?: unknown
}

/** Nothing, if it is blank or it is not right. */
function givenTo(question: Question, values: Record<string, unknown>): Given | undefined {
  const { answer } = checkAnswer(question, valueIn(values, question))
  return answer === undefined ? undefined : { answer }
}

/** An object has more names than the ones that somebody wrote, such as `constructor`. */
const valueIn = (values: Record<string, unknown>, { id }: Question): unknown =>
  Object.hasOwn(values, id) ? values[id] : undefined

const chosenIn = (question: Question, { answer }: Given): string[] =>
  answer === undefined ? [] : (typeOf(question).outcomes?.of(answer as Answer) ?? [])

function isTrue({ answers, min, max, answered }: Check, question: Question, given: Given): boolean {
  if (answered !== undefined) return answered === (given.answer !== undefined)
  if (given.answer === undefined) return false
  if (answers) return chosenIn(question, given).some((answer) => answers.includes(answer))
  return !isOver(min, given.answer) && !isOver(given.answer, max)
}

/** Below 0, if there is no such page. After the last one, for the end. */
export const placeOf = (pages: Page[], target: string | undefined) =>
  target === theEnd ? pages.length : pages.findIndex(({ id }) => id === target)
