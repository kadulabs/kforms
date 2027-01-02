import { type Answers, answerLines, checkAnswer } from './answers.ts'
import { type Form, questionsOf } from './form.ts'
import type { Chooser } from './places.ts'
import { calculationOf, rowCalculationOf } from './questions/calculation.ts'
import { cleanText } from './questions/clean.ts'
import type { Answer, Question, QuestionTypeName } from './questions/index.ts'
import type { Choice } from './questions/options.ts'
import type { Cell, Row, TableColumn } from './questions/table.ts'
import { type Filled, teamQuestionsOf } from './team.ts'

// After a form, another one can be offered that already has some of the answers: the justification of an aid, or the certificate of
// a course. What is brought is only to begin with: who answers can change it.

/** What each question of the next form begins with, by its identifier: a question of the one before, or `ownNumber`. */
export type Brought = Record<string, string>

/** The number of what was sent. No question has a capital letter in its identifier. */
export const ownNumber = 'submissionNumber'

/** Why two submissions are not linked. */
export type Unlinked = 'anonymous' | 'account' | 'time-limit'

/**
 * Of what is chosen, what does not say of whom the other one is. Nothing goes from an anonymous one, nor to it: who reads both would
 * find the same answers with a name and without it. And if only one of them keeps who sends it, the number would say it.
 */
export function withoutWho(brought: Brought, unlinked?: Unlinked): Brought {
  if (unlinked === 'anonymous') return {}
  if (unlinked !== 'account') return brought
  return Object.fromEntries(Object.entries(brought).filter(([, from]) => from !== ownNumber))
}

/**
 * The files are of who sent them and nobody can accept something beforehand. An opinion is of what was asked then, and its options are
 * other ones in each form.
 */
const ofItsOwn = new Set<QuestionTypeName>(['file', 'consent', 'matrix', 'ranking', 'rating', 'nps'])

/** Without any, it is calculated, or it has to be answered each time. */
export const canBegin = (question: Question): boolean =>
  !ofItsOwn.has(question.type) && !calculationOf(question)

/** The ones of a form that can go to another one: also what the unit fills in, if who sent it reads it. */
export const questionsToBring = (form: Form): Question[] =>
  [...questionsOf(form.pages), ...teamQuestionsOf(form).filter(({ told }) => told)].filter(
    ({ type }) => !ofItsOwn.has(type),
  )

const isChooser = (question: Question): question is Chooser =>
  question.type === 'choice' || question.type === 'choices'

const nameOf = ({ label }: { label: string }) => cleanText(label).toLowerCase()

/** The options with the same name: each form gives them its own identifiers. */
function sameNames<Each extends { id: string; label: string }>(to: Each[], from: Each[]): Map<string, Each> {
  const byName = new Map(to.map((each) => [nameOf(each), each]))
  return new Map(
    from.flatMap((each) => {
      const same = byName.get(nameOf(each))
      return same ? [[each.id, same]] : []
    }),
  )
}

/** What is calculated in each row is calculated again. */
const sameColumns = (to: TableColumn[], from: TableColumn[]) =>
  [...sameNames(to, from)].filter(
    ([id, column]) => column.type === from.find((each) => each.id === id)!.type && !rowCalculationOf(column),
  )

/** Whether a question can begin with the answer to another one. In a text almost everything can be written. */
export function canBring(to: Question, from: Question): boolean {
  if (!canBegin(to) || ofItsOwn.has(from.type)) return false
  if (to.type === 'text') return from.type !== 'table'
  if (isChooser(to)) return isChooser(from) && sameNames(to.options, from.options).size > 0
  if (to.type === 'number') return from.type === 'number' && to.unit === from.unit
  if (to.type === 'table') return from.type === 'table' && sameColumns(to.columns, from.columns).length > 0
  return to.type === from.type
}

/** Of each one there is usually only one in a form, whatever it is called. */
const ofAPerson = new Set<QuestionTypeName>(['email', 'phone', 'identity', 'iban', 'postcode'])

const isOnly = (questions: Question[], { type }: Question) =>
  questions.filter((each) => each.type === type).length === 1

/** What is probably wanted: the ones that are called the same or are the same one, as in a copy, and what there is only one of. */
export function proposeBrought(form: Form, next: Form): Brought {
  const sources = questionsToBring(form)
  const targets = questionsOf(next.pages).filter(canBegin)
  return Object.fromEntries(
    targets.flatMap((to) => {
      const suiting = sources.filter((from) => canBring(to, from))
      const found =
        suiting.find((from) => nameOf(from) === nameOf(to)) ??
        suiting.find(({ id }) => id === to.id) ??
        suiting.find(
          (from) =>
            ofAPerson.has(to.type) && from.type === to.type && isOnly(targets, to) && isOnly(sources, from),
        )
      return found ? [[to.id, found.id]] : []
    }),
  )
}

interface SentBefore {
  number: string
  /** What was answered, and what its person reads of the unit. */
  filled: Filled[]
  /** The one in which it is written, when it goes to a text. */
  language: string
}

/** The answers with which the next form begins. Without the ones that it does not accept: it can have changed since it was chosen. */
export function bringAnswers(
  next: Form,
  brought: Brought,
  { number, filled, language }: SentBefore,
): Answers {
  const byQuestion = new Map(filled.map((each) => [each.question.id, each]))
  return Object.fromEntries(
    questionsOf(next.pages).flatMap((to) => {
      const from = Object.hasOwn(brought, to.id) ? brought[to.id] : undefined
      if (from === undefined || !canBegin(to)) return []
      const { answer } = checkAnswer(to, from === ownNumber ? number : valueFrom(byQuestion.get(from), to))
      return answer === undefined ? [] : [[to.id, answer]]
    }),
  )
  function valueFrom(given: Filled | undefined, to: Question): unknown {
    return given && canBring(to, given.question) ? bring(to, given, language) : undefined
  }
}

function bring(to: Question, { question: from, answer }: Filled, language: string): unknown {
  if (to.type === 'text') return answerLines(from, answer, language).join(from.type === 'text' ? '\n' : ', ')
  if (isChooser(to) && isChooser(from)) return choose(to, from, answer)
  if (to.type === 'table' && from.type === 'table') return rowsFor(to, from, answer as Row[])
  return answer
}

/** One that asks which one is not chosen by an option that did not ask for it. */
function choose(to: Chooser, from: Chooser, answer: Answer): unknown {
  const same = sameNames(to.options, from.options)
  const chosen = (from.type === 'choice' ? [answer] : answer) as Choice[]
  const found = chosen.flatMap(({ option, text }) => {
    const other = same.get(option)
    if (!other || (other.asksWhich && text === undefined)) return []
    return [{ option: other.id, ...(other.asksWhich && { text }) }]
  })
  if (to.type === 'choices') return found.length > 0 ? found : undefined
  return chosen.length === 1 ? found[0] : undefined
}

type Table = Extract<Question, { type: 'table' }>

function rowsFor(to: Table, from: Table, rows: Row[]): Row[] {
  const columns = sameColumns(to.columns, from.columns)
  const cellIn = (id: string, column: TableColumn, cell: Cell): Cell | undefined => {
    if (column.type !== 'choice') return cell
    const before = from.columns.find((each) => each.id === id) as Extract<TableColumn, { type: 'choice' }>
    const option = sameNames(column.options, before.options).get((cell as Choice).option)
    return option && { option: option.id }
  }
  return rows.map((row) =>
    Object.fromEntries(
      columns.flatMap(([id, column]) => {
        const cell = row[id] === undefined ? undefined : cellIn(id, column, row[id])
        return cell === undefined ? [] : [[column.id, cell]]
      }),
    ),
  )
}
