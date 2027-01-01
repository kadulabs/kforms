import { cleanText } from './clean.ts'
import { endOfAddress, patternProblem, reviewPattern } from './pattern.ts'
import { defineType, questionSchema } from './type.ts'

/**
 * What browsers accept in a field of this kind, and with a dot after the @: without it, it is always a mistake.
 * https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address
 */
const pattern =
  /^[\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i

/** The address without what is around it. Nothing, if it is not one. */
export function readEmail(value: string): string | undefined {
  const address = cleanText(value)
  return address.length <= 254 && pattern.test(address) ? address : undefined
}

/** Each address of a text that comes from another program, or what is not one. */
export interface FoundEmail {
  /** As it is in the text. */
  written: string
  /** From 1. */
  line: number
  /** Nothing if it is not an address. */
  email?: string | undefined
  /** The same one is before in the text. */
  isRepeated: boolean
}

/** What is between two commas, or two semicolons. There can be a name beside the address, as in `Ana García <ana@example.org>`. */
interface Piece {
  written: string
  found: FoundEmail[]
}

const readLines = (text: string): { written: string; pieces: Piece[] }[] => {
  const seen = new Set<string>()
  const read = (written: string, line: number): FoundEmail => {
    const address = readEmail(written)
    const key = address?.toLowerCase()
    const isRepeated = key !== undefined && seen.has(key)
    if (key) seen.add(key)
    return { written, line, email: address, isRepeated }
  }
  return text.split('\n').map((line, index) => ({
    written: line,
    pieces: line
      .split(';')
      // The name can have a comma, as in `García, Ana <ana@example.org>`.
      .flatMap((part) => (part.includes('<') ? [part] : part.split(',')))
      .map((part) => part.trim())
      .filter(Boolean)
      .map((written) => {
        const words = written.split(/[\s,<>"()]+/).filter((word) => word.includes('@'))
        return { written, found: (words.length > 0 ? words : [written]).map((each) => read(each, index + 1)) }
      }),
  }))
}

const allFound = (text: string) =>
  readLines(text).flatMap(({ pieces }) => pieces.flatMap(({ found }) => found))

/** The addresses of a text, each of them once, and what else there is in it. */
export function readEmails(text: string): {
  emails: string[]
  wrong: Pick<FoundEmail, 'written' | 'line'>[]
  repeated: string[]
} {
  const found = allFound(text)
  const repeated = new Map<string, string>()
  for (const { email: address, isRepeated } of found)
    if (address && isRepeated) repeated.set(address.toLowerCase(), address)
  return {
    emails: found.flatMap(({ email: address, isRepeated }) => (address && !isRepeated ? [address] : [])),
    wrong: found.flatMap(({ email: address, written, line }) => (address ? [] : [{ written, line }])),
    repeated: [...repeated.values()],
  }
}

/** The same text without some of what there is in it. The lines where nothing goes stay as they are. */
export function withoutEmails(text: string, goes: (found: FoundEmail) => boolean): string {
  return readLines(text)
    .flatMap(({ written, pieces }) => {
      const left = pieces.map((piece) => {
        const found = piece.found.filter((each) => !goes(each))
        return found.length === piece.found.length ? [piece.written] : found.map((each) => each.written)
      })
      if (pieces.every((piece, index) => left[index]!.length > 0 && left[index]![0] === piece.written))
        return [written]
      const kept = left.flat()
      return kept.length > 0 ? [kept.join(kept.some((each) => each.includes('<')) ? '; ' : ', ')] : []
    })
    .join('\n')
}

export const email = defineType({
  schema: questionSchema('email', { pattern: endOfAddress }),
  isOfSomebody: true,
  review: (question) => reviewPattern(question.pattern),
  read(value, { pattern: asked }) {
    if (typeof value !== 'string') return { problem: { code: 'wrong-kind' } }
    if (cleanText(value) === '') return undefined
    const answer = readEmail(value)
    if (!answer) return { problem: { code: 'not-an-email' } }
    const code = patternProblem(answer, asked, true)
    return code ? { problem: { code } } : { answer }
  },
  lines: (answer) => [answer],
  written: (answer) => answer,
})
