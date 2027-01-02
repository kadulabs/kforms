import { isStop } from './answers.ts'
import { faultIn } from './calculation/calculate.ts'
import { questionsIn } from './calculation/parse.ts'
import { deciderOf, isAlwaysIn, isDecider, jumpsOf, mistakeIn, outcomesOf, placeOf } from './branching.ts'
import { type Block, everyPage, type Form, type Page, questionsOf } from './form.ts'
import {
  type Check,
  checksOf,
  type Condition,
  type ConditionName,
  requiredIfOf,
} from './questions/branches.ts'
import { calculationOf, rowCalculationOf } from './questions/calculation.ts'
import type { Question } from './questions/index.ts'
import { isFromToday, limitsFrom, typeOfLimits } from './questions/limits.ts'
import type { Mistake, MistakeCode } from './questions/type.ts'

/** The conditions, the jumps, the limits and what is calculated, that depend on another answer, when they cannot be. */
export function reviewBranches(form: Form): Mistake[] {
  const { pages } = form
  const mistakes: Mistake[] = []
  // What the unit fills in can depend on what has been sent, and not the other way round.
  const questions = questionsOf(everyPage(form))
  const places = new Map(questions.map((question, index) => [question.id, { question, index }]))
  /** The question that something depends on, if it can. `before` is how many questions there are before it. */
  const sourceOf = (id: string, path: string, before: number, block?: Block): Question | undefined => {
    const source = places.get(id)
    const code: MistakeCode | undefined = !source
      ? 'no-source'
      : source.index >= before
        ? 'source-not-before'
        : block && canComeBefore(block, questions[before]!, source.question)
          ? 'source-moves'
          : undefined
    if (code) mistakes.push({ path, code, detail: id })
    return code ? undefined : source?.question
  }
  const reviewCheck = (check: Check, path: string, before: number, block?: Block) => {
    const source = sourceOf(check.question, path, before, block)
    const mistake = source && mistakeIn(check, source)
    if (mistake) mistakes.push({ path, ...mistake })
  }
  const reviewLimitsOf = (question: Question, path: string, before: number, block: Block) => {
    for (const { name, from } of limitsFrom(question)) {
      if (isFromToday(from)) continue
      const source = sourceOf(from.question, `${path}.${name}`, before, block)
      if (source && source.type !== typeOfLimits(question.type))
        mistakes.push({ path: `${path}.${name}`, code: 'source-of-other-type', detail: from.question })
    }
  }
  const reviewOptionsOf = (question: Question, path: string, before: number, block: Block) => {
    if (!('optionsBy' in question) || !question.optionsBy) return
    const source = sourceOf(question.optionsBy, `${path}.optionsBy`, before, block)
    if (!source) return
    const outcomes = outcomesOf(source).map(({ id }) => id)
    if (outcomes.length === 0)
      mistakes.push({ path: `${path}.optionsBy`, code: 'source-of-other-type', detail: source.id })
    else
      for (const [index, { onlyWith }] of question.options.entries()) {
        const inOption = `${path}.options[${index}].onlyWith`
        const unknown = onlyWith?.find((answer) => !outcomes.includes(answer))
        if (onlyWith?.length === 0) mistakes.push({ path: inOption, code: 'never-offered' })
        else if (unknown !== undefined)
          mistakes.push({ path: inOption, code: 'unknown-answer', detail: unknown })
      }
  }
  /** `ofRow` is what a column has in its row, by its identifier. Nothing, if it does not go before it. */
  const reviewFormula = (
    formula: string,
    result: Question,
    path: string,
    before: number,
    block: Block,
    ofRow = new Map<string, Question | undefined>(),
  ) => {
    const inFormula = `${path}.calculation.formula`
    const sources = new Map(
      questionsIn(formula).map((id) => {
        if (!ofRow.has(id)) return [id, sourceOf(id, inFormula, before, block)]
        if (!ofRow.get(id)) mistakes.push({ path: inFormula, code: 'source-not-before', detail: id })
        return [id, ofRow.get(id)]
      }),
    )
    if ([...sources.values()].includes(undefined)) return
    const fault = faultIn(formula, result, (id) => sources.get(id) && { question: sources.get(id)! })
    if (!fault) return
    const { code, text } = fault
    mistakes.push(
      code === 'empty'
        ? { path: inFormula, code: 'no-formula' }
        : {
            path: inFormula,
            code: 'wrong-formula',
            detail: code,
            ...(text !== undefined && { other: text }),
          },
    )
  }
  const reviewCalculationsOf = (question: Question, path: string, before: number, block: Block) => {
    const calculation = calculationOf(question)
    if (calculation) reviewFormula(calculation.formula, question, path, before, block)
    if (question.type !== 'table') return
    for (const [index, column] of question.columns.entries()) {
      const inRow = rowCalculationOf(column)
      const ofRow = new Map(
        question.columns.map((each, place) => [each.id, place < index ? (each as Question) : undefined]),
      )
      if (inRow)
        reviewFormula(inRow.formula, column as Question, `${path}.columns[${index}]`, before, block, ofRow)
    }
  }
  const reviewCondition = (
    condition: Condition | undefined,
    path: string,
    before: number,
    block?: Block,
    name: ConditionName = 'showIf',
  ) => {
    for (const [index, check] of checksOf(condition).entries())
      reviewCheck(check, `${path}.${name}${placeOfCheck(condition!, index)}`, before, block)
  }
  const reviewTarget = (target: string | undefined, path: string, index: number) => {
    if (target === undefined) return
    const place = placeOf(pages, target)
    if (place > index) return
    mistakes.push({ path, code: place < 0 ? 'no-target' : 'target-not-after', detail: target })
  }

  let before = 0
  for (const [p, page] of everyPage(form).entries()) {
    const inPage = p < pages.length ? `pages[${p}]` : 'team'
    reviewCondition(page.showIf, inPage, before)
    reviewTarget(page.goTo, `${inPage}.goTo`, p)
    const decider = deciderOf(page)
    for (const [b, block] of page.blocks.entries()) {
      reviewCondition(block.showIf, `${inPage}.blocks[${b}]`, before)
      if (isStop(block) && !block.showIf && !canBeSkipped(everyPage(form), p))
        mistakes.push({ path: `${inPage}.blocks[${b}].notice`, code: 'stops-everybody' })
      for (const [q, question] of block.questions.entries()) {
        const path = `${inPage}.blocks[${b}].questions[${q}]`
        reviewCondition(question.showIf, path, before, block)
        reviewCondition(requiredIfOf(question), path, before, block, 'requiredIf')
        reviewLimitsOf(question, path, before, block)
        reviewOptionsOf(question, path, before, block)
        reviewCalculationsOf(question, path, before, block)
        // It would not be known which one of the two to obey.
        if (isDecider(question) && question !== decider)
          mistakes.push({ path: `${path}.goTo`, code: 'two-deciders', detail: decider!.id })
        const outcomes = outcomesOf(question)
        for (const [answer, target] of jumpsOf(question))
          if (outcomes.some(({ id }) => id === answer)) reviewTarget(target, `${path}.goTo.${answer}`, p)
          else mistakes.push({ path: `${path}.goTo.${answer}`, code: 'unknown-answer', detail: answer })
        before += 1
      }
    }
  }
  // Without the right places it cannot be known.
  return mistakes.length > 0 ? mistakes : unreachable(pages)
}

const placeOfCheck = (condition: Condition, index: number): string => {
  const name = ['all', 'any'].find((each) => each in condition)
  return name ? `.${name}[${index}]` : ''
}

/** Whether somebody can go from the beginning to the end without seeing a page. */
const canBeSkipped = (pages: Page[], index: number): boolean =>
  pages[index]!.showIf !== undefined ||
  pages
    .slice(0, index)
    .some((page) =>
      [page.goTo, ...questionsOf([page]).flatMap((question) => [...jumpsOf(question).values()])].some(
        (target) => target !== undefined && placeOf(pages, target) > index,
      ),
    )

/** The pages where nobody arrives, whatever they answer. */
function unreachable(pages: Page[]): Mistake[] {
  const reached = new Set([0])
  for (const [index, page] of pages.entries()) {
    if (!reached.has(index)) continue
    const decider = deciderOf(page)
    const jumps = decider ? jumpsOf(decider) : new Map<string, string>()
    for (const target of jumps.values()) reached.add(placeOf(pages, target))
    const isDecided =
      decider?.required === true &&
      isAlwaysSeen(page, decider) &&
      outcomesOf(decider).every(({ id }) => jumps.has(id))
    if (!isDecided) reached.add(page.goTo === undefined ? index + 1 : placeOf(pages, page.goTo))
    if (!questionsOf([page]).some((question) => isAlwaysSeen(page, question))) reached.add(index + 1)
  }
  return pages.flatMap((_, index) =>
    reached.has(index) ? [] : [{ path: `pages[${index}]`, code: 'unreachable' as const }],
  )
}

const isAlwaysSeen = (page: Page, question: Question) => !page.showIf && isAlwaysIn(page, question)

/** In a block that is shuffled, whether somebody can see a question before the one that decides if it appears. */
function canComeBefore({ shuffle, questions }: Block, question: Question, source: Question): boolean {
  const place = questions.indexOf(source)
  if (!shuffle || place < 0) return false
  return !source.fixed || (!question.fixed && questions.slice(0, place).some(({ fixed }) => !fixed))
}
