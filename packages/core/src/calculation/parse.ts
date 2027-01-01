import { idPattern } from '../questions/id.ts'

// What a formula says, as a tree. It is a small language of its own, and it is never run as a program: it can only add, compare
// and call the functions of `functions.ts`. Nothing in it can repeat itself, so it always ends.

/** The longest formula that can be written. */
export const longestFormula = 2000
/** How many things can be inside others. */
const deepest = 50

export type Node =
  | { is: 'value'; value: number | string }
  /** An answer, or whether one of its options is chosen. */
  | { is: 'answer'; question: string; option?: string }
  /** The operators are functions too: `+` is one of two things. */
  | { is: 'call'; name: string; args: Node[] }

/** Why a formula cannot be calculated. */
export interface Fault {
  code: FaultCode
  /** The piece that is wrong, as it is written in the formula. */
  text?: string
  /** What it needs there, and what there is. */
  wanted?: string
  got?: string
}
export type FaultCode =
  | 'empty'
  | 'unfinished'
  | 'unexpected'
  | 'too-deep'
  | 'unknown-function'
  | 'unknown-name'
  | 'wrong-count'
  | 'wrong-kind'
  | 'not-usable'
  | 'unknown-option'
  | 'other-result'

export const isFault = (value: object): value is Fault => 'code' in value

export interface Token {
  is: 'number' | 'text' | 'answer' | 'name' | 'sign' | 'space' | 'unknown'
  text: string
}

const id = idPattern.slice(1, -1)
/** In the order in which they are tried. */
const shapes: [Token['is'], RegExp][] = [
  ['space', /\s+/uy],
  ['number', /\d+(\.\d+)?/uy],
  ['text', /"(?:[^"]|"")*"/uy],
  ['answer', new RegExp(`\\{${id}(:${id})?\\}`, 'uy')],
  ['name', /\p{L}[\p{L}\p{N}]*/uy],
  ['sign', /<=|>=|<>|[-+*/&=<>(),%]/uy],
  // What was written in the editor between brackets, and is not the name of any question.
  ['unknown', /\[[^\]]*\]?|"[^]*|[^]/uy],
]

/** All of it: joined again, they are the same text. */
export function tokensOf(formula: string): Token[] {
  const tokens: Token[] = []
  let at = 0
  while (at < formula.length) {
    for (const [is, shape] of shapes) {
      shape.lastIndex = at
      const [text] = shape.exec(formula) ?? []
      if (!text) continue
      tokens.push({ is, text })
      at += text.length
      break
    }
  }
  return tokens
}

/** What is inside `{campus:north}`. */
export function readAnswer(text: string): { question: string; option?: string } {
  const [question = '', option] = text.slice(1, -1).split(':')
  return { question, ...(option !== undefined && { option }) }
}

export const writeAnswer = ({ question, option }: { question: string; option?: string }): string =>
  `{${question}${option === undefined ? '' : `:${option}`}}`

/** The questions that a formula uses, each one only once. */
export const questionsIn = (formula: string): string[] => [
  ...new Set(
    tokensOf(formula).flatMap(({ is, text }) => (is === 'answer' ? [readAnswer(text).question] : [])),
  ),
]

/** The same formula about other questions. */
export const withQuestionsOf = (formula: string, change: (question: string) => string): string =>
  tokensOf(formula)
    .map(({ is, text }) => {
      if (is !== 'answer') return text
      const answer = readAnswer(text)
      return writeAnswer({ ...answer, question: change(answer.question) })
    })
    .join('')

/** From the ones that are done last to the ones that are done first. */
const levels = [['=', '<>', '<', '<=', '>', '>='], ['&'], ['+', '-'], ['*', '/']]

const parsed = new Map<string, Node | Fault>()

/** The same formula is calculated again and again while somebody answers. */
export function parse(formula: string): Node | Fault {
  const known = parsed.get(formula)
  if (known) return known
  if (parsed.size > 500) parsed.clear()
  const result = read(tokensOf(formula).filter(({ is }) => is !== 'space'))
  parsed.set(formula, result)
  return result
}

function read(tokens: Token[]): Node | Fault {
  if (tokens.length === 0) return { code: 'empty' }
  let at = 0
  let depth = 0
  const isNext = (...signs: string[]) => tokens[at]?.is === 'sign' && signs.includes(tokens[at]!.text)
  /** What there is where something else has to be. */
  const surprise = (): Fault => {
    const token = tokens[at]
    if (!token) return { code: 'unfinished' }
    return { code: token.text.startsWith('[') ? 'unknown-name' : 'unexpected', text: token.text }
  }
  const deeper = (next: () => Node | Fault): Node | Fault => {
    depth += 1
    const result = depth > deepest ? ({ code: 'too-deep' } as const) : next()
    depth -= 1
    return result
  }
  const operation = (level: number): Node | Fault => {
    const signs = levels[level]
    if (!signs) return signed()
    let left = operation(level + 1)
    while (!isFault(left) && isNext(...signs)) {
      const name = tokens[at++]!.text
      const right = operation(level + 1)
      if (isFault(right)) return right
      left = { is: 'call', name, args: [left, right] }
      // `1 < 2 < 3` does not say what it seems to say.
      if (level === 0 && isNext(...signs)) return surprise()
    }
    return left
  }
  const signed = (): Node | Fault => {
    if (!isNext('-', '+')) return percentage()
    const sign = tokens[at++]!.text
    const value = deeper(signed)
    return isFault(value) || sign === '+' ? value : { is: 'call', name: '±', args: [value] }
  }
  const percentage = (): Node | Fault => {
    let value = single()
    while (!isFault(value) && isNext('%')) {
      at += 1
      value = { is: 'call', name: '%', args: [value] }
    }
    return value
  }
  const single = (): Node | Fault => {
    const token = tokens[at]
    if (isNext('(')) {
      at += 1
      const inside = deeper(() => operation(0))
      if (isFault(inside)) return inside
      if (!isNext(')')) return surprise()
      at += 1
      return inside
    }
    if (!token || token.is === 'sign' || token.is === 'unknown') return surprise()
    at += 1
    if (token.is === 'number') return { is: 'value', value: Number(token.text) }
    if (token.is === 'text') return { is: 'value', value: token.text.slice(1, -1).replaceAll('""', '"') }
    if (token.is === 'answer') return { is: 'answer', ...readAnswer(token.text) }
    return call(token.text)
  }
  const call = (name: string): Node | Fault => {
    if (!isNext('(')) return { code: 'unexpected', text: name }
    at += 1
    const args: Node[] = []
    while (!isNext(')')) {
      if (args.length > 0) {
        if (!isNext(',')) return surprise()
        at += 1
      }
      const arg = deeper(() => operation(0))
      if (isFault(arg)) return arg
      args.push(arg)
    }
    at += 1
    return { is: 'call', name, args }
  }
  const all = operation(0)
  return isFault(all) || at === tokens.length ? all : surprise()
}
