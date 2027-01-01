import {
  calculationOf,
  columnKinds,
  everyPage,
  type Fault,
  faultIn,
  type Form,
  type FunctionName,
  functionNames,
  type Kind,
  kindInFormula,
  kindOfColumn,
  outcomesOf,
  type Question,
  questionsIn,
  questionsOf,
  readAnswer,
  type TableColumn,
  tokensOf,
  writeAnswer,
} from '@kaduforms/core'
import { messages } from '../messages.ts'
import { nameOf } from './names.ts'

// A form keeps its formulas with the identifiers of the questions: `if({room:double}, {nights} * 60.5, 0)`. Who writes them
// reads the names, as in a spreadsheet: `SI([¿Qué habitación?: Doble]; [¿Cuántas noches?] * 60,5; 0)`. It is changed piece by
// piece, so that what is half written is kept as it is.

const text = messages.edit.calculation

/** The longest name of a question that is written whole. */
const longest = 60
/** What is between brackets cannot have more brackets. */
const shorten = (name: string) => {
  const clean = name.replace(/\s+/g, ' ').replaceAll('[', '(').replaceAll(']', ')').trim()
  return clean.length > longest ? `${clean.slice(0, longest - 1).trim()}…` : clean
}

/** What is the same for who writes it by hand: capital letters, accents, and the signs of a question. */
const loosely = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300\u0301\u0308¿?¡!]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*:\s*/g, ':')
    .trim()

/** What a question has inside that can be in a formula by itself: an option, or a column of a table. */
export interface Inside {
  id: string
  name: string
  kind?: Kind
}
export function insideOf(question: Question): Inside[] {
  const { option, column } = messages.edit.untitled
  if (question.type === 'table')
    return question.columns.map((each) => ({
      id: each.id,
      name: each.label.trim() || column,
      kind: kindOfColumn(each),
    }))
  return outcomesOf(question).map(({ id, label }) => ({ id, name: label.trim() || option }))
}

export interface FormulaNames {
  /** As it is read. */
  shown(formula: string): string
  /** As it is kept. */
  kept(written: string): string
  /** The name of an answer, or of one of its options or its columns, with its brackets. */
  nameOf(question: string, option?: string): string
}

export type Table = Extract<Question, { type: 'table' }>
export const nameOfColumn = ({ label }: TableColumn): string => label.trim() || messages.edit.untitled.column

/** With a table, for the formulas of its columns: there, the ones of its row are as if they were questions. */
export function formulaNames(form: Form, table?: Table): FormulaNames {
  const names = new Map<string, string>()
  const taken = new Map<string, string>()
  const add = (piece: string, name: string) => {
    let free = name
    for (let number = 2; taken.has(free); number++) free = `${name} (${number})`
    taken.set(free, piece)
    names.set(piece, free)
    return free
  }
  const addAll = (question: Question, called: string) => {
    const piece = writeAnswer({ question: question.id })
    if (names.has(piece)) return
    const name = add(piece, shorten(called))
    for (const inside of insideOf(question))
      add(writeAnswer({ question: question.id, option: inside.id }), `${name}: ${shorten(inside.name)}`)
  }
  const columns = table?.columns ?? []
  for (const column of columns) addAll(column as Question, nameOfColumn(column))
  const questions = questionsOf(everyPage(form)).filter(({ id }) => id !== table?.id)
  for (const question of questions) addAll(question, nameOf({ kind: 'question', part: question }))
  const byHand = new Map<string, string | undefined>()
  for (const [name, piece] of taken) byHand.set(loosely(name), byHand.has(loosely(name)) ? undefined : piece)
  // Out of its table, a column is called `[Gastos: Importe]`. Somebody can write it also here.
  for (const column of columns) {
    const name = loosely(
      `${shorten(nameOf({ kind: 'question', part: table! }))}: ${shorten(nameOfColumn(column))}`,
    )
    if (!byHand.has(name)) byHand.set(name, writeAnswer({ question: column.id }))
  }
  const nameOfPiece = (piece: string) => `[${names.get(piece) ?? text.gone}]`

  return {
    nameOf: (question, option) =>
      nameOfPiece(writeAnswer({ question, ...(option !== undefined && { option }) })),
    shown: (formula) =>
      tokensOf(formula)
        .map(({ is, text: piece }) => {
          if (is === 'answer') return nameOfPiece(writeAnswer(readAnswer(piece)))
          if (is === 'number') return piece.replace('.', ',')
          if (is === 'name') return nameOfFunction(piece)
          return piece === ',' ? ';' : piece
        })
        .join(''),
    kept: (written) =>
      piecesOf(written)
        .map((piece) => {
          if (piece.startsWith('['))
            return taken.get(piece.slice(1, -1)) ?? byHand.get(loosely(piece.slice(1, -1))) ?? piece
          if (/^["«“]/.test(piece)) return quoted(piece)
          if (/^\d/.test(piece)) return toNumber(piece)
          if (/^\p{L}/u.test(piece)) return functions.get(loosely(piece)) ?? piece
          return signs[piece] ?? piece
        })
        .join(''),
  }
}

/** A name, a text, a number, a function, or any other sign by itself. */
const piecesOf = (written: string): string[] =>
  written.match(
    /\[[^\]]*\]?|"(?:[^"]|"")*"?|«[^»]*»?|“[^”]*”?|\d[\d.]*(?:,\d+)?|\p{L}[\p{L}\p{N}.]*|[^]/gu,
  ) ?? []

/** The other ways to write the same thing. */
const signs: Record<string, string> = {
  ';': ',',
  '×': '*',
  '·': '*',
  '÷': '/',
  '−': '-',
  '–': '-',
  '≤': '<=',
  '≥': '>=',
  '≠': '<>',
}

/** With the quotes of the keyboard. One that is not closed stays so, to say it. */
function quoted(piece: string): string {
  if (piece.startsWith('"')) return piece
  const isClosed = /[»”]$/.test(piece)
  return `"${piece.slice(1, isClosed ? -1 : undefined).replaceAll('"', '""')}${isClosed ? '"' : ''}`
}

/** From `1.250,5` to `1250.5`. */
const toNumber = (piece: string) =>
  (/^\d{1,3}(\.\d{3})+(,|$)/.test(piece) ? piece.replaceAll('.', '') : piece).replace(',', '.')

const isFunction = (name: string): name is FunctionName => (functionNames as string[]).includes(name)
export const nameOfFunction = (name: string): string => (isFunction(name) ? text.functions[name].name : name)
const functions = new Map(functionNames.map((name) => [loosely(text.functions[name].name), name] as const))

/** In the order in which they are looked for. */
export const functionGroups: Record<keyof typeof text.groups, FunctionName[]> = {
  number: ['sum', 'average', 'min', 'max', 'round', 'roundUp', 'roundDown', 'count'],
  day: [
    'today',
    'daysBetween',
    'yearsBetween',
    'addDays',
    'addMonths',
    'year',
    'month',
    'weekday',
    'minutesBetween',
    'hoursBetween',
    'addMinutes',
  ],
  choice: ['if', 'and', 'or', 'not', 'isBlank', 'ifBlank'],
  text: ['upper', 'lower'],
}

/** What is wrong with how a question is calculated, when the questions that it uses are where they have to be. */
function faultOf(form: Form, question: Question, table?: Table): Fault | undefined {
  const calculation = calculationOf(question)
  if (!calculation) return undefined
  const questions = [...((table?.columns ?? []) as Question[]), ...questionsOf(everyPage(form))]
  return faultIn(calculation.formula, question, (id) => {
    const found = questions.find((each) => each.id === id)
    return found && { question: found }
  })
}

/** The same, for who writes it. With a table, `question` is one of its columns. */
export function faultText(form: Form, question: Question, table?: Table): string | undefined {
  const fault = faultOf(form, question, table)
  if (!fault) return undefined
  const { code, wanted, got, text: piece = '' } = fault
  const { faults, kinds } = text
  const names = formulaNames(form, table)
  const kindOf = (kind: string | undefined) => kinds[kind as keyof typeof kinds]
  const how = isFunction(piece) ? text.functions[piece] : undefined
  // One in each row is not one by itself.
  const isColumn = got !== undefined && (got in columnKinds || got === 'rows')
  if (isColumn && !['sum', 'average', 'min', 'max'].includes(piece)) return faults.several(kindOf(got))
  switch (code) {
    case 'unexpected':
      return faults.unexpected(names.shown(piece))
    case 'unknown-name':
      return (table ? text.inRow : faults)['unknown-name'](piece.replace(/^\[|\]$/g, ''))
    case 'unknown-function':
      return faults['unknown-function'](piece)
    case 'wrong-count':
      return faults['wrong-count'](how?.how ?? piece)
    case 'wrong-kind':
      if (got === 'option') return faults.option
      return faults['wrong-kind'](
        how ? how.name : `«${piece === '±' ? '-' : piece}»`,
        kindOf(wanted),
        kindOf(got),
      )
    case 'not-usable':
    case 'unknown-option':
      return faults[code](names.nameOf(piece).slice(1, -1))
    case 'other-result':
      return (table ? text.inRow : faults)['other-result'](kindOf(got), kindOf(wanted))
    default:
      return faults[code]
  }
}

/** The names of the questions that are used to calculate another one. */
export const usedIn = (form: Form, question: Question): string[] => {
  const used = questionsIn(calculationOf(question)?.formula ?? '')
  return questionsOf(everyPage(form))
    .filter(({ id }) => used.includes(id))
    .map((part) => nameOf({ kind: 'question', part }))
}

/** Whether its answer can be in a formula. */
export const isUsable = (question: Question): boolean => kindInFormula(question) !== undefined
