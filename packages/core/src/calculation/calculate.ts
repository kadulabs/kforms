import { formatDay, formatNumber, formatYesNo } from '../format.ts'
import { type Answer, type Question, typeOf } from '../questions/index.ts'
import { cellText, type Row, type TableColumn } from '../questions/table.ts'
import {
  columnKinds,
  type Kind,
  roundTo,
  tidy,
  type Value,
  type Wanted,
  type Way,
  waysOf,
} from './functions.ts'
import { type Fault, isFault, type Node, parse } from './parse.ts'

/** A question that goes before, and what is answered to it. */
export interface Known {
  question: Question
  answer?: unknown
}

export interface Around {
  /** Nothing, if there is not one that goes before. */
  find(question: string): Known | undefined
  /** The day when it is answered. Without it, what depends on it is not known. */
  today?: string | undefined
  language?: string | undefined
}

/** What can be calculated, with what. */
export interface Result {
  value?: number | string
  /** It depends on the day, and it is not known which one it is. */
  needsDay?: boolean
}

/** A piece that is already understood. */
interface Piece {
  kind: Kind
  /** It is the same whatever is answered, like a number that is written in the formula. */
  isFixed?: boolean
  /** Of several things, how many they are. */
  run(): Value
  /** What there is in a column, without what is blank. */
  all?(): Value[]
  /** The same, as it is read. */
  read(): string | undefined
}

/** What an answer is in a formula. Nothing, if it cannot be there. */
export function kindInFormula(question: Question): Kind | undefined {
  switch (question.type) {
    case 'yes-no':
    case 'consent':
      return 'boolean'
    case 'choice':
      return 'option'
    case 'choices':
      return 'options'
    case 'file':
      return 'files'
    case 'table':
      return 'rows'
    case 'matrix':
    case 'ranking':
    case 'schedule':
      return undefined
    default: {
      const { kind } = typeOf(question)
      return kind === 'file' ? 'files' : (kind ?? 'text')
    }
  }
}

/** The types of question whose answer can be calculated, with what it is. */
const results: Partial<Record<Question['type'], Kind>> = {
  number: 'number',
  date: 'day',
  time: 'time',
  text: 'text',
}
export const canCalculate = ({ type }: Question): boolean => type in results

/** What is wrong with a formula, before anybody answers. */
export function faultIn(formula: string, question: Question, find: Around['find']): Fault | undefined {
  const piece = understand(formula, { find })
  if (isFault(piece)) return piece
  const wanted = results[question.type]
  // Everything can be read as a text.
  return wanted === 'text' || wanted === piece.kind
    ? undefined
    : { code: 'other-result', got: piece.kind, ...(wanted && { wanted }) }
}

/** The answer of a question that is calculated. What is wrong in a draft gives nothing. */
export function calculate(formula: string, question: Question, around: Around): Result {
  let needsDay = false
  const today = () => {
    needsDay ||= around.today === undefined
    return around.today
  }
  const piece = understand(formula, around, today)
  if (isFault(piece)) return {}
  const wanted = results[question.type]
  const value = wanted === 'text' ? piece.read() : wanted === piece.kind ? piece.run() : undefined
  if (needsDay) return { needsDay }
  if (typeof value === 'string' && value !== '') return { value }
  // To divide by zero gives something that is not a number.
  if (typeof value !== 'number' || !Number.isFinite(value)) return {}
  return { value: roundTo(tidy(value), ('decimals' in question && question.decimals) || 0) }
}

function understand(formula: string, around: Around, today: () => string | undefined = () => undefined) {
  const tree = parse(formula)
  return isFault(tree) ? tree : pieceOf(tree, around, today)
}

function pieceOf(node: Node, around: Around, today: () => string | undefined): Piece | Fault {
  const { language } = around
  if (node.is === 'value') {
    const { value } = node
    return { ...asPiece(typeof value === 'number' ? 'number' : 'text', () => value, language), isFixed: true }
  }
  if (node.is === 'answer') return ofAnswer(node, around)
  const ways = waysOf(node.name)
  if (!ways) return { code: 'unknown-function', text: node.name }
  const args: Piece[] = []
  for (const each of node.args) {
    const piece = pieceOf(each, around, today)
    if (isFault(piece)) return piece
    args.push(piece)
  }
  const possible = ways.flatMap((way) => {
    const wanted = way.takes(args.length)
    return wanted ? [{ way, wanted }] : []
  })
  if (possible.length === 0) return { code: 'wrong-count', text: node.name }
  const found = possible.find(({ way, wanted }) =>
    args.every(({ kind }, index) => fits(kind, wanted[index]!, way)),
  )
  if (!found) {
    const { way, wanted } = possible[0]!
    const wrong = args.findIndex(({ kind }, index) => !fits(kind, wanted[index]!, way))
    return { code: 'wrong-kind', text: node.name, wanted: wanted[wrong]!, got: args[wrong]!.kind }
  }
  const { way, wanted } = found
  const isFixed = args.every((arg) => arg.isFixed)
  const run = () => {
    const values = args.map((arg, index) => {
      if (way.joins && arg.all) return arg.all()
      return [wanted[index] === 'readable' ? arg.read() : arg.run()]
    })
    const isAnswered = values.some((each, index) => !args[index]!.isFixed && each.some(isThere))
    return way.chooses && !isFixed && !isAnswered ? undefined : way.run(values.flat(), today)
  }
  return { ...asPiece(way.gives, run, language), isFixed }
}

const isThere = (value: Value) => value !== undefined

const fits = (kind: Kind, wanted: Wanted, { joins }: Way) =>
  wanted === 'any' ||
  wanted === 'readable' ||
  wanted === kind ||
  (joins === true && kind in columnKinds && columnKinds[kind as keyof typeof columnKinds] === wanted)

function ofAnswer({ question: id, option }: Extract<Node, { is: 'answer' }>, around: Around): Piece | Fault {
  const known = around.find(id)
  if (!known) return { code: 'unknown-name', text: id }
  const { question, answer } = known
  if (question.type === 'table' && option !== undefined)
    return ofColumn(question, option, answer as Row[] | undefined, around.language)
  const type = typeOf(question)
  const { outcomes } = type
  const chosen = answer === undefined ? [] : (outcomes?.of(answer as Answer) ?? [])
  if (option !== undefined) {
    if (!outcomes?.all(question).some((each) => each.id === option))
      return { code: 'unknown-option', text: id }
    // In one of several, to leave it all blank is to choose none.
    const isKnown = answer !== undefined || question.type === 'choices'
    return asPiece('boolean', () => (isKnown ? chosen.includes(option) : undefined), around.language)
  }
  const kind = kindInFormula(question)
  if (!kind) return { code: 'not-usable', text: id }
  return {
    kind,
    run() {
      if (kind === 'options') return chosen.length
      if (kind === 'files' || kind === 'rows') return Array.isArray(answer) ? answer.length : 0
      if (kind === 'option') return chosen[0]
      // Nobody can say that something is not accepted: to leave it blank is to say it.
      return question.type === 'consent' ? answer === true : (answer as Value)
    },
    read: () =>
      answer === undefined ? undefined : type.lines(answer as Answer, question, around.language).join(', '),
  }
}

/** What there is in a column of a table, from its first row to its last one. */
function ofColumn(
  { id, columns }: Extract<Question, { type: 'table' }>,
  name: string,
  rows: Row[] = [],
  language: string | undefined,
): Piece | Fault {
  const column = columns.find((each) => each.id === name)
  if (!column) return { code: 'unknown-option', text: id }
  const all = () => rows.flatMap((row) => (Object.hasOwn(row, name) ? [row[name]!] : []))
  return {
    kind: kindOfColumn(column),
    all: () => all() as Value[],
    run: () => all().length,
    read: () =>
      all()
        .map((cell) => cellText(cell, column, language))
        .join(', ') || undefined,
  }
}

/** What a column of a table is in a formula. */
export function kindOfColumn({ type }: TableColumn): Kind {
  if (type === 'number') return 'numbers'
  if (type === 'date') return 'days'
  return type === 'time' ? 'times' : 'texts'
}

const asPiece = (kind: Kind, run: () => Value, language: string | undefined): Piece => ({
  kind,
  run,
  read() {
    const value = run()
    if (value === undefined) return undefined
    if (typeof value === 'boolean') return formatYesNo(value, language)
    if (typeof value === 'number')
      return Number.isFinite(value) ? formatNumber(tidy(value), language) : undefined
    return kind === 'day' ? formatDay(value, language) : value
  },
})
