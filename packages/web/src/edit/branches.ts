import {
  type Check,
  checksOf,
  type Condition,
  type ConditionName,
  deciderOf,
  everyPage,
  type Form,
  formatAmount,
  formatDay,
  isAnyEnough,
  isFromToday,
  jumpsOf,
  limitsFrom,
  type MistakeCode,
  outcomesOf,
  type Page,
  type Part,
  type Question,
  questionsOf,
  requiredIfOf,
  reviewBranches,
  scaleOf,
  theEnd,
  usedToCalculate,
} from '@kaduforms/core'
import { messages } from '../messages.ts'
import { faultText, isUsable, nameOfColumn, type Table } from './formula-names.ts'
import { nameOf, nameOfPage } from './names.ts'
import { partAt } from './part-at.ts'

// How the conditions and the jumps are said to who writes the form.

const text = messages.edit.branches

export interface BranchProblem {
  what: string
  /** Of a condition, and not of where it goes: which one, and of which one of its checks. */
  of?: ConditionName
  check?: number
  /** Of a limit that depends on another answer. */
  limit?: 'min' | 'max'
  /** Of the options that depend on another answer. */
  isOptions?: boolean
  /** Of how it is calculated. */
  isFormula?: boolean
  /** Of how a column of a table is calculated: which one, and what is wrong, without saying its name. */
  column?: { id: string; what: string }
  /** Of a block that does not let anybody go on. */
  isNotice?: boolean
}

/** From `showIf.all[1]` to `showIf`. Nothing, if it is not of a condition. */
export const conditionIn = (rest: string): ConditionName | undefined =>
  (['showIf', 'requiredIf'] as const).find((name) => rest.startsWith(name))
/** From `showIf.all[1]` to 1. With a single one, it is the first. */
export const placeOfCheck = (rest: string): number => Number(/\[(\d+)\]/.exec(rest)?.[1] ?? 0)

/** What is wrong in the formula of a column of a table. Nothing, if it is not of one. */
export function problemInColumn(form: Form, code: MistakeCode, question: Question | undefined, rest: string) {
  const [, index] = /^columns\[(\d+)\]\.calculation/.exec(rest) ?? []
  if (question?.type !== 'table' || index === undefined) return undefined
  const table: Table = question
  const column = table.columns[Number(index)]!
  const { inFormula, formula } = messages.publish.mistakes.ofColumns
  const what =
    (code === 'wrong-formula' && faultText(form, column as Question, table)) ||
    inFormula[code as keyof typeof inFormula]
  return { id: column.id, what, whole: formula(nameOfColumn(column), what) }
}

/** What is wrong with the conditions and the jumps, by the identifier of its part. What is only half done is not here. */
export function branchProblems(form: Form): ReadonlyMap<string, BranchProblem> {
  const problems = new Map<string, BranchProblem>()
  for (const { path, code } of reviewBranches(form)) {
    const { page, block, question, rest } = partAt(form, path)
    const { id } = (question ?? block ?? page)!
    const of = conditionIn(rest)
    const inColumn = problemInColumn(form, code, question, rest)
    if (code !== 'no-answers' && code !== 'no-formula' && !problems.has(id))
      problems.set(id, {
        what:
          inColumn?.whole ??
          ((code === 'wrong-formula' && question && faultText(form, question)) ||
            messages.publish.mistakes.ofBranches[code as keyof typeof messages.publish.mistakes.ofBranches]),
        ...(inColumn && { column: inColumn }),
        ...(of && { of, check: placeOfCheck(rest) }),
        ...((rest === 'min' || rest === 'max') && { limit: rest }),
        ...(rest === 'notice' && { isNotice: true }),
        ...(rest.startsWith('options') && { isOptions: true }),
        ...(rest.startsWith('calculation') && { isFormula: true }),
      })
  }
  return problems
}

const nameOfQuestion = (part: Question) => nameOf({ kind: 'question', part })

/** Such as «¿Cuántas personas?», «es» and «20 o más». */
export interface SaidCheck {
  question: string
  verb: string
  what?: string
}

export interface SaidCondition {
  checks: SaidCheck[]
  /** What is between each thing and the next one. */
  joint: string
}

/** With what something appears. Nothing, if it is half done. */
export function conditionOf(form: Form, condition: Condition): SaidCondition | undefined {
  const questions = questionsOf(everyPage(form))
  const checks = checksOf(condition).map((check): SaidCheck | undefined => {
    const question = questions.find((each) => each.id === check.question)
    const said = question && sayCheck(check, question)
    return said && { question: nameOfQuestion(question), ...said }
  })
  if (checks.length === 0 || checks.includes(undefined)) return undefined
  return { checks: checks as SaidCheck[], joint: isAnyEnough(condition) ? text.or : text.and }
}

/** The same one, for where there is only text. */
export function conditionText({ checks, joint }: SaidCondition): string {
  const said = checks.map(({ question, verb, what }) => [question, verb, what].filter(Boolean).join(' '))
  return `${text.onlyIf} ${said.join(joint)}`
}

function sayCheck(check: Check, question: Question): Omit<SaidCheck, 'question'> | undefined {
  const { answers, answered } = check
  const isConsent = question.type === 'consent'
  if (answered !== undefined || isConsent) {
    const states = isConsent ? text.states.consent : text.states.usual
    return { verb: answered === false ? states.blank : states.answered }
  }
  if (answers) return answers.length > 0 ? sayAnswers(question, answers) : undefined
  const what = sayLimits(check, question)
  return what === undefined ? undefined : { verb: text.is, what }
}

function sayLimits({ min, max }: Check, question: Question): string | undefined {
  const words = text.limits[question.type === 'date' || question.type === 'time' ? question.type : 'number']
  const say = (limit: number | string) =>
    question.type === 'date'
      ? formatDay(limit)
      : typeof limit === 'number'
        ? formatAmount(limit, question.type === 'number' ? question.unit : undefined)
        : limit
  if (min === undefined) return max === undefined ? undefined : words.atMost(say(max))
  if (max === undefined) return words.atLeast(say(min))
  return min === max ? say(min) : text.limits.between(say(min), say(max))
}

function sayAnswers(question: Question, answers: string[]) {
  const outcomes = outcomesOf(question)
  const places = answers.map((answer) => outcomes.findIndex((each) => each.id === answer))
  const [first = 0, last = 0] = [Math.min(...places), Math.max(...places)]
  const isRow = scaleOf(question) !== undefined && answers.length > 2 && last - first === answers.length - 1
  const labelAt = (place: number) => outcomes[place]?.label.trim() || messages.edit.untitled.option
  return {
    // Several can be chosen: with one of these it is enough.
    verb: question.type === 'choices' ? text.has : text.is,
    what: isRow ? text.fromTo(labelAt(first), labelAt(last)) : text.either(places.map(labelAt)),
  }
}

/** The questions of before, by their pages. Without a part, all of them. */
export function sourcesFor(form: Form, part?: string): { page: Page; questions: Question[] }[] {
  const sources: { page: Page; questions: Question[] }[] = []
  for (const page of everyPage(form)) {
    if (page.id === part) return sources
    const questions: Question[] = []
    sources.push({ page, questions })
    for (const block of page.blocks) {
      if (block.id === part) return sources
      for (const question of block.questions) {
        if (question.id === part) return sources
        questions.push(question)
      }
    }
  }
  return sources
}

/** The ones of them that can be in a formula. */
export const usableBefore = (form: Form, part: string): Question[] =>
  sourcesFor(form, part)
    .flatMap(({ questions }) => questions)
    .filter(isUsable)

/** What appears with an answer, or has to be answered with it. */
export const changedBy = (form: Form, question: string, answer: string) =>
  changedWith(form, question, ({ answers, answered }) => answered === true || !!answers?.includes(answer))

/** The same with an amount or a day, or without any answer: it cannot be said next to each answer. */
export const changedByOthers = (form: Form, question: Question) =>
  changedWith(
    form,
    question.id,
    ({ answers, answered }) => !answers && (answered !== true || outcomesOf(question).length === 0),
  )

export interface Shown {
  id: string
  name: string
}
/** The ones whose limit is the answer to a question. */
export const limitedBy = (form: Form, question: string): Shown[] =>
  questionsOf(everyPage(form))
    .filter((each) => limitsFrom(each).some(({ from }) => !isFromToday(from) && from.question === question))
    .map((each) => ({ id: each.id, name: nameOfQuestion(each) }))

/** The ones whose options depend on the answer to a question. */
export const offeredBy = (form: Form, question: string): Shown[] =>
  questionsOf(everyPage(form))
    .filter((each) => 'optionsBy' in each && each.optionsBy === question)
    .map((each) => ({ id: each.id, name: nameOfQuestion(each) }))

/** The ones that are calculated with the answer to a question. */
export const calculatedBy = (form: Form, question: string): Shown[] =>
  questionsOf(everyPage(form))
    .filter((each) => usedToCalculate(each).includes(question))
    .map((each) => ({ id: each.id, name: nameOfQuestion(each) }))

/** The name of the question on which the options of another one depend, if it is there. */
export const sourceOfOptions = (form: Form, question: Question): string | undefined => {
  const source =
    'optionsBy' in question && questionsOf(everyPage(form)).find(({ id }) => id === question.optionsBy)
  return source ? nameOfQuestion(source) : undefined
}

export interface Changed {
  shown: Shown[]
  required: Shown[]
}

function changedWith(form: Form, question: string, isSo: (check: Check) => boolean): Changed {
  const pages = everyPage(form)
  const depends = (condition: Condition | undefined) =>
    checksOf(condition).some((check) => check.question === question && isSo(check))
  const isShown = ({ showIf }: Part) => depends(showIf)
  return {
    shown: pages.flatMap((page) => [
      ...(isShown(page) ? [{ id: page.id, name: nameOfPage(page) }] : []),
      ...page.blocks.flatMap((block) => [
        ...(isShown(block) ? [{ id: block.id, name: nameOf({ kind: 'block', part: block }) }] : []),
        ...block.questions.filter(isShown).map((each) => ({ id: each.id, name: nameOfQuestion(each) })),
      ]),
    ]),
    required: questionsOf(pages)
      .filter((each) => depends(requiredIfOf(each)))
      .map((each) => ({ id: each.id, name: nameOfQuestion(each) })),
  }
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
