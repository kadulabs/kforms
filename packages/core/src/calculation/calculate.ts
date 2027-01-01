import { formatDay, formatNumber, formatYesNo } from '../format.ts'
import { type Answer, type Question, typeOf } from '../questions/index.ts'
import { type Kind, roundTo, tidy, type Value, type Wanted, waysOf } from './functions.ts'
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
  run(): Value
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
    case 'matrix':
    case 'ranking':
    case 'table':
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
    return asPiece(typeof value === 'number' ? 'number' : 'text', () => value, language)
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
  const found = possible.find(({ wanted }) => args.every(({ kind }, index) => fits(kind, wanted[index]!)))
  if (!found) {
    const { wanted } = possible[0]!
    const wrong = args.findIndex(({ kind }, index) => !fits(kind, wanted[index]!))
    return { code: 'wrong-kind', text: node.name, wanted: wanted[wrong]!, got: args[wrong]!.kind }
  }
  const { way, wanted } = found
  return asPiece(
    way.gives,
    () =>
      way.run(
        args.map((arg, index) => (wanted[index] === 'readable' ? arg.read() : arg.run())),
        today,
      ),
    language,
  )
}

const fits = (kind: Kind, wanted: Wanted) => wanted === 'any' || wanted === 'readable' || wanted === kind

function ofAnswer({ question: id, option }: Extract<Node, { is: 'answer' }>, around: Around): Piece | Fault {
  const known = around.find(id)
  if (!known) return { code: 'unknown-name', text: id }
  const { question, answer } = known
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
      if (kind === 'files') return Array.isArray(answer) ? answer.length : 0
      if (kind === 'option') return chosen[0]
      // Nobody can say that something is not accepted: to leave it blank is to say it.
      return question.type === 'consent' ? answer === true : (answer as Value)
    },
    read: () =>
      answer === undefined ? undefined : type.lines(answer as Answer, question, around.language).join(', '),
  }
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
