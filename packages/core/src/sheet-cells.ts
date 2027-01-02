import { type Answers, cellsOf, checkAnswer, type Column, columnsOf } from './answers.ts'
import { seenWith, type Sent, teamWith } from './branching.ts'
import { type Form, type Page, questionsOf } from './form.ts'
import { isSame } from './nodes.ts'
import { isCalculated } from './questions/calculation.ts'
import type { Answer, Question } from './questions/index.ts'
import type { Choice, Option } from './questions/options.ts'
import { simplified } from './simplified.ts'
import { canBeOfTeam, everyFilled, filledIn, teamQuestionsOf } from './team.ts'
import { typedNumber, withoutUnit } from './typed-number.ts'

// The unit fills in many submissions at once in a spreadsheet, that is the one that is downloaded, with one column for each
// question. What a person reads in a cell becomes an answer again. It can also write whole submissions, one for each person.

/** What a cell has. The days and the times are texts, such as `2027-03-15` and `09:30`. */
export type SheetCell = string | number | boolean

/** What is calculated comes out by itself, and a whole table, a schedule or an order does not fit in a cell to write it. */
export const canBeInSheet = (question: Question): boolean =>
  !isCalculated(question) && !['table', 'schedule', 'ranking'].includes(question.type)

export interface TeamColumn extends Column {
  question: Question
  /** Who has sent it reads it. */
  isTold: boolean
}

/** What the unit can fill in with a spreadsheet, as it is in this version. */
export const teamColumnsOf = (form: Form): TeamColumn[] =>
  teamQuestionsOf(form)
    .filter(canBeInSheet)
    .flatMap((question) =>
      columnsOf(question).map((column) => ({ ...column, question, isTold: question.told ?? false })),
    )

/** What the unit can write for somebody with a spreadsheet. Nobody can accept anything for another person. */
export const canBeDelivered = (question: Question): boolean =>
  canBeInSheet(question) && canBeOfTeam(question.type)

export const deliveryColumnsOf = ({ pages }: Form): (Column & { question: Question })[] =>
  questionsOf(pages)
    .filter(canBeDelivered)
    .flatMap((question) => columnsOf(question).map((column) => ({ ...column, question })))

/** What a row of the sheet says of a submission. */
export interface SheetRow {
  /** All of them, to check them as if somebody had written them in its page: also what was there and the sheet does not change. */
  values: Record<string, unknown>
  /** The questions with something new that, with what was answered, are not asked. */
  notAsked: string[]
}

/** By column. Nothing, if it says nothing new: a blank cell does not remove what there was. */
export function readSheetRow(
  form: Form,
  sent: Sent,
  before: Answers,
  cells: Record<string, SheetCell>,
): SheetRow | undefined {
  const now = new Map(everyFilled([form], before).map(({ question, answer }) => [question.id, answer]))
  const given = givenIn(teamQuestionsOf(form).filter(canBeInSheet), now, cells)
  if (given.length === 0) return undefined
  const values = { ...Object.fromEntries(now), ...Object.fromEntries(given) }
  const page = teamWith(form, sent, values)
  return { values, notAsked: notIn(page ? [page] : [], given) }
}

/** The same, of what is written for somebody: what the form asks. What was there and is no longer asked is left out. */
export function readDeliveryRow(form: Form, before: Answers, cells: Record<string, SheetCell>): SheetRow {
  const questions = questionsOf(form.pages)
  const now = new Map(filledIn(questions, before).map(({ question, answer }) => [question.id, answer]))
  const given = givenIn(questions.filter(canBeDelivered), now, cells)
  // What is no longer right also goes, so that somebody writes another thing.
  const kept = questions.flatMap(({ id }) => (Object.hasOwn(before, id) ? [[id, before[id]] as const] : []))
  const values = { ...Object.fromEntries(kept), ...Object.fromEntries(given) }
  return { values, notAsked: notIn(seenWith(form, values).pages, given) }
}

type Written = (readonly [id: string, value: unknown])[]

const givenIn = (
  questions: Question[],
  now: Map<string, Answer>,
  cells: Record<string, SheetCell>,
): Written =>
  questions.flatMap((question) => {
    const value = valueIn(question, cells, now.get(question.id))
    return value === undefined ? [] : [[question.id, value] as const]
  })

function notIn(pages: Page[], given: Written): string[] {
  const seen = new Set(questionsOf(pages).map(({ id }) => id))
  return given.map(([id]) => id).filter((id) => !seen.has(id))
}

/** What is written for a question. Nothing, if it is blank or it is what there was. */
function valueIn(question: Question, cells: Record<string, SheetCell>, before: Answer | undefined): unknown {
  const columns = columnsOf(question)
  const was = before === undefined ? [] : cellsOf(question, before)
  const written = columns.flatMap(({ id }, index) => {
    const cell = Object.hasOwn(cells, id) ? cells[id]! : ''
    const isBlank = typeof cell === 'string' && cell.trim() === ''
    return isBlank || (typeof cell === 'string' && tidy(cell) === tidy(was[index] ?? ''))
      ? []
      : [{ id, cell }]
  })
  if (written.length === 0) return undefined
  if (question.type === 'matrix') {
    const rows = written.map(({ id, cell }) => [id.slice(question.id.length + 1), levelIn(question, cell)])
    return { ...(before as Record<string, string> | undefined), ...Object.fromEntries(rows) }
  }
  const value = readCell(question, written[0]!.cell)
  const { answer } = checkAnswer(question, value)
  // `300`, where it was already 300.
  return answer !== undefined && isSame(answer, before) ? undefined : value
}

const tidy = (text: string) => text.replaceAll(/\s+/g, ' ').trim()

/** What `core` checks. What cannot be understood stays as it is written, to say that it is wrong. */
function readCell(question: Question, cell: SheetCell): unknown {
  switch (question.type) {
    case 'number':
      return typedNumber(withoutUnit(exact(cell), question.unit), question.decimals)
    case 'rating':
    case 'nps':
      return typedNumber(cell)
    case 'date':
      return dayIn(toText(cell))
    case 'time':
      // The seconds are of the spreadsheet.
      return toText(cell).replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1')
    case 'yes-no':
      return typeof cell === 'boolean' ? cell : (said.get(simplified(toText(cell))) ?? cell)
    case 'choice':
      return choiceIn(toText(cell), question.options) ?? cell
    case 'choices':
      return choicesIn(piecesOf(toText(cell)), question.options) ?? [cell]
    case 'postcode':
      // A spreadsheet takes `08001` for a number.
      return toText(cell).padStart(typeof cell === 'number' ? 5 : 0, '0')
    default:
      return toText(cell)
  }
}

const said = new Map([
  ['si', true],
  ['no', false],
  ['verdadero', true],
  ['falso', false],
  ['true', true],
  ['false', false],
])

/** A spreadsheet keeps 0.1 + 0.2 with all its decimals, and shows 0.3. */
const exact = (cell: SheetCell) => (typeof cell === 'number' ? Number(cell.toPrecision(15)) : cell)

const toText = (cell: SheetCell): string =>
  typeof cell === 'boolean' ? (cell ? 'Sí' : 'No') : `${exact(cell)}`.trim()

/** `15/3/2027`, `15-03-2027` or `2027-03-15`, also with an hour after it. */
function dayIn(text: string): string {
  const [, day, month, year] = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text) ?? []
  if (year) return `${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`
  return text.replace(/^(\d{4}-\d{2}-\d{2})[ T].*$/, '$1')
}

/** With or without accents, and without looking at the capital letters nor at how they are separated. */
const plain = (text: string) => simplified(piecesOf(text).join(', '))
const piecesOf = (text: string) =>
  text
    .split(/[,;\n]/)
    .map(tidy)
    .filter(Boolean)

/** The options by their name, once for all the rows: there can be thousands, and many options in a question. */
const named = new WeakMap<Option[], Map<string, Option>>()
function byName(options: Option[]): Map<string, Option> {
  const known = named.get(options)
  if (known) return known
  // With the same name, the first one.
  const names = new Map(options.toReversed().map((option) => [plain(option.label), option]))
  named.set(options, names)
  return names
}

/** An option by its name, and what is written after it if it asks for it: `Otra: el sábado`. */
function choiceIn(text: string, options: Option[]): Choice | undefined {
  const names = byName(options)
  const option = names.get(plain(text))
  if (option) return { option: option.id }
  const [, name = '', which = ''] = /^([^:]*):(.*)$/s.exec(text) ?? []
  const asking = names.get(plain(name))
  return asking?.asksWhich ? { option: asking.id, text: tidy(which) } : undefined
}

/** With more it is another thing, and to look for them would take too long. */
const mostPieces = 200

/** Several, one after another. The name of an option can have commas too. */
function choicesIn(pieces: string[], options: Option[]): Choice[] | undefined {
  if (pieces.length > mostPieces) return undefined
  // What there is from each piece to the last one. It starts at the end, so what comes after is already known.
  const from: (Choice[] | undefined)[] = Array.from({ length: pieces.length })
  from.push([])
  for (let start = pieces.length - 1; start >= 0; start -= 1)
    for (let end = start + 1; end <= pieces.length && !from[start]; end += 1) {
      const others = from[end]
      const choice = others && choiceIn(pieces.slice(start, end).join(', '), options)
      if (choice) from[start] = [choice, ...others]
    }
  return from[0]
}

/** The identifier of the option of a row in a scale, or what is written. */
const levelIn = ({ options }: Extract<Question, { type: 'matrix' }>, cell: SheetCell): string =>
  options.find(({ label }) => plain(label) === plain(toText(cell)))?.id ?? toText(cell)
