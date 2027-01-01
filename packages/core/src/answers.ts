import { seenWith } from './branching.ts'
import { type Block, type Form, type Page, questionsOf } from './form.ts'
import { calculationOf, isCalculated } from './questions/calculation.ts'
import { type Answer, type Question, typeOf } from './questions/index.ts'
import type { Problem, ProblemCode } from './questions/type.ts'

/** By the identifier of its question. The ones without an answer are not here. */
export type Answers = Record<string, Answer>

export interface AnswerProblem extends Omit<Problem, 'code'> {
  /** Nothing if the question is not in the form: its name comes from outside, and it is not repeated. */
  question?: string
  /** The one that does not let somebody go on, in place of a question. */
  block?: string
  code: ProblemCode | 'unknown-question' | 'stopped'
}

export interface Checked {
  /** Also the ones that are half done, that have a problem too. */
  answers: Answers
  problems: AnswerProblem[]
}

/**
 * The answer as it is kept, or what is wrong. Nothing, if it is blank and that is allowed. Of one that is calculated, what
 * comes out counts, and not what is given, unless it is only a proposal; if it is not known, as when it is read a month later,
 * it is what was kept.
 */
export function checkAnswer(question: Question, value: unknown): { answer?: Answer; problem?: Problem } {
  const read = (given: unknown) =>
    given === undefined || given === null ? undefined : typeOf(question).read(given, question)
  const { result, canChange } = calculationOf(question) ?? {}
  const reading = (result && !canChange ? undefined : read(value)) ?? read(result?.answer)
  return reading ?? (question.required && !isCalculated(question) ? { problem: { code: 'missing' } } : {})
}

/**
 * What came out where it is only a proposal, if it is known: the form has to be the one that `seenWith` gives. Somebody has
 * changed it if their answer is another one.
 */
export function proposalOf(question: Question): Answer | undefined {
  const { result, canChange } = calculationOf(question) ?? {}
  if (!canChange || result?.answer === undefined) return undefined
  return typeOf(question).read(result.answer, question)?.answer ?? result.answer
}

/** An answer that is already checked, as a person reads it. Without the language, in Spanish. */
export const answerLines = (question: Question, answer: Answer, language?: string): string[] =>
  typeOf(question).lines(answer, question, language)

/** What an answer is for a program: a number, a day such as `2027-03-15`, a time such as `09:30`, or a text. The one of a file is its name. */
export type AnswerKind = 'number' | 'day' | 'time' | 'text' | 'file'
export const kindOf = (question: Question): AnswerKind => typeOf(question).kind ?? 'text'

/** What is answered says who somebody is: it is not for a wall, nor for anybody to read. What is written in a text can also say it. */
export function isOfSomebody(question: Question): boolean {
  const { isOfSomebody: isIt } = typeOf(question)
  return (typeof isIt === 'function' ? isIt(question) : isIt) ?? false
}

/** What people answer together can be shown to others, or on a wall. */
export const isToBeShown = (question: Question): boolean =>
  !isOfSomebody(question) && !typeOf(question).isOnlyToSend

/** What a question takes in a table. Almost all of them, only one column, with the identifier of the question. */
export interface Column {
  id: string
  label: string
  kind: AnswerKind
  /** What its numbers are of. */
  unit?: string
}

export function columnsOf(question: Question): Column[] {
  const { id, label } = question
  const columns = typeOf(question).columns?.(question) ?? [{ id, label }]
  const unit = question.type === 'number' ? question.unit : undefined
  return columns.map((column) => ({ ...column, kind: kindOf(question), ...(unit && { unit }) }))
}

/** What is read in each one of its columns. */
export const cellsOf = (question: Question, answer: Answer, language?: string): string[] =>
  typeOf(question).cells?.(answer, question, language) ?? [answerLines(question, answer, language).join(', ')]

/** What the browser checks before going to the next page. */
export const checkPage = (page: Page, values: Record<string, unknown>): Checked => check([page], values)

/**
 * The whole form. The browser and the server use this one, and only what it returns is kept. What somebody with these answers
 * does not see is not checked, and is left out.
 */
export function checkAnswers(form: Form, values: Record<string, unknown>): Checked {
  const known = new Set(questionsOf(form.pages).map(({ id }) => id))
  const { answers, problems } = check(seenWith(form, values).pages, values)
  return {
    answers,
    problems: Object.keys(values).every((id) => known.has(id))
      ? problems
      : [...problems, { code: 'unknown-question' }],
  }
}

/** What is seen, with what it is answered. */
function check(pages: Page[], values: Record<string, unknown>): Checked {
  const answers: [string, Answer][] = []
  const problems: AnswerProblem[] = pages
    .flatMap(({ blocks }) => blocks.filter(isStop))
    .map(({ id }) => ({ block: id, code: 'stopped' }))
  for (const question of questionsOf(pages)) {
    // An object has more names than the ones that somebody wrote, such as `constructor`.
    const result = checkAnswer(question, Object.hasOwn(values, question.id) ? values[question.id] : undefined)
    if (result.problem) problems.push({ question: question.id, ...result.problem })
    if (result.answer !== undefined) answers.push([question.id, result.answer])
  }
  return { answers: Object.fromEntries(answers), problems }
}

/** Who sees it cannot send the form with these answers. */
export const isStop = ({ notice }: Block): boolean => notice === 'stop'
