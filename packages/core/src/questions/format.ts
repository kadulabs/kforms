import { type Static, Type } from 'typebox'
import { Id } from './id.ts'

// A text never has anything besides what it says: what is seen of it goes apart, and says from which character to which one.
// So a table, a mail or a voice have the text as it is, and what does not know about this loses nothing.

/** They are names, and not colours: each one is seen well over the background that there is. */
export const inks = ['gray', 'red', 'orange', 'green', 'blue', 'purple'] as const
export type Ink = (typeof inks)[number]

const yes = Type.Optional(Type.Boolean())
const place = {
  /** The first character that it takes, counting from zero. */
  from: Type.Integer({ minimum: 0 }),
  /** The one after the last one. */
  to: Type.Integer({ minimum: 1 }),
}
const styles = {
  bold: yes,
  italic: yes,
  underline: yes,
  ink: Type.Optional(Type.Unsafe<Ink>(Type.String({ pattern: `^(${inks.join('|')})$` }))),
  /** In LaTeX. It is seen instead of the text, that is how it is read aloud. */
  math: Type.Optional(Type.String({ minLength: 1, maxLength: 1000 })),
}
const strict = { additionalProperties: false }
/** Any other thing could be a program. */
const canBeLink = /^(https?:\/\/|mailto:)\S+$/

export const Mark = Type.Object(
  {
    ...place,
    ...styles,
    size: Type.Optional(Type.Unsafe<'small' | 'large'>(Type.String({ pattern: '^(small|large)$' }))),
    link: Type.Optional(Type.String({ maxLength: 2000, pattern: canBeLink.source })),
    /** For a formula, that is then not in the middle of the sentence. */
    ownLine: yes,
  },
  strict,
)
/** How a datum is written, in the text of a letter. Without it, as it is always read. What does not go with it does not count. */
export const datumWays = ['short', 'weekday', 'plain', 'words', 'boxes', 'capitals'] as const
export type DatumWay = (typeof datumWays)[number]
export const LetterMark = Type.Object(
  {
    ...Mark.properties,
    as: Type.Optional(Type.Unsafe<DatumWay>(Type.String({ pattern: `^(${datumWays.join('|')})$` }))),
    /** The passage of the letter that it is in: it is only written if its condition is true. */
    passage: Type.Optional(Id),
  },
  strict,
)
/** Only a letter has `as` and `passage`. */
export type Mark = Static<typeof LetterMark>
/** An option is pressed to choose it, so nothing else can be pressed inside it. */
export const OptionMark = Type.Object({ ...place, ...styles }, strict)

/** Where somebody wants to go, as they have written it: people do not write what goes before `www`. */
export function linkOf(written: string): string | undefined {
  const link = written.trim()
  const whole = canBeLink.test(link)
    ? link
    : /^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(link)
      ? `mailto:${link}`
      : /^[^\s@:/.]+(\.[^\s@:/.]+)+(:\d+)?([/?#]\S*)?$/.test(link)
        ? `https://${link}`
        : undefined
  return whole && whole.length <= 2000 ? whole : undefined
}

/** What is not the place: how it is seen. */
export type Look = Omit<Mark, keyof typeof place>

/** The marks of each one of the texts of something. */
export const formatOf = <const Name extends string>(
  names: Name[],
  each: typeof Mark | typeof OptionMark | typeof LetterMark = Mark,
) =>
  Type.Optional(
    Type.Unsafe<{ [name in Name]?: Mark[] }>(
      Type.Object(Object.fromEntries(names.map((name) => [name, Type.Optional(Type.Array(each))])), strict),
    ),
  )

/** In order, without the ones that are over another one, and inside the text. Two that go together and look the same are one. */
export function tidyMarks(text: string, marks: readonly Mark[] = []): Mark[] {
  const tidy: Mark[] = []
  for (const { from, to, ...all } of marks.toSorted((one, other) => one.from - other.from)) {
    const last = tidy.at(-1)
    const [start, end] = [Math.max(from, last?.to ?? 0), Math.min(to, text.length)]
    const look = lookOf(all, text.slice(start, end))
    if (start >= end || Object.keys(look).length === 0) continue
    if (last?.to === start && isAlike(last, look)) last.to = end
    else tidy.push({ from: start, to: end, ...look })
  }
  return tidy
}

/** A formula is seen in its own way, and it is always in one line. */
function lookOf({ math, ownLine, ...look }: Look, text: string): Look {
  if (math && !text.includes('\n'))
    return { math, ...(ownLine && { ownLine }), ...(look.passage && { passage: look.passage }) }
  return Object.fromEntries(Object.entries(look).filter(([, value]) => value))
}

/** Two formulas are still two, even if they are the same one. */
const isAlike = (one: Look, other: Look) =>
  one.math === undefined &&
  other.math === undefined &&
  one.bold === other.bold &&
  one.italic === other.italic &&
  one.underline === other.underline &&
  one.ink === other.ink &&
  one.size === other.size &&
  one.link === other.link &&
  one.as === other.as &&
  one.passage === other.passage

/** A part of a text that looks the same from the beginning to the end. */
export interface Run extends Look {
  text: string
}

/** A text of one line, in the parts in which its look changes. An address that is only written is also a link. */
export const runsOf = (text: string, marks?: readonly Mark[]): Run[] =>
  asWritten(text, 0, tidyMarks(text, marks)).flatMap(withLinks)

/** From the place where the text begins in the one that has the marks. */
function asWritten(text: string, start: number, marks: readonly Mark[]): Run[] {
  const runs: Run[] = []
  let done = 0
  const add = (end: number, look: Look = {}) => {
    const to = Math.min(end, text.length)
    if (to > done) runs.push({ text: text.slice(done, to), ...look })
    done = Math.max(done, to)
  }
  for (const { from, to, ...look } of marks) {
    add(from - start)
    if (to > start) add(to - start, look)
  }
  add(text.length)
  return runs
}

/** What goes at the end of a sentence is not of the address. */
const address = /https?:\/\/[^\s<>"'«»“”()]*[^\s<>"'«»“”().,;:!?…]/g

function withLinks(run: Run): Run[] {
  if (run.link !== undefined || run.math !== undefined) return [run]
  const runs: Run[] = []
  let done = 0
  for (const { 0: link, index } of run.text.matchAll(address)) {
    if (index > done) runs.push({ ...run, text: run.text.slice(done, index) })
    runs.push({ ...run, text: link, link })
    done = index + link.length
  }
  if (done < run.text.length) runs.push({ ...run, text: run.text.slice(done) })
  return runs
}

type LineKind = 'text' | 'dots' | 'numbers'
export interface Line {
  kind: LineKind
  /** Its number, in a list that has them. */
  number: number
  /** Without the dash, or the number. */
  runs: Run[]
}

/** `- one thing`, or `1. one thing`. The space is needed: «1.500» is not in a list. */
const item = /^(?:[-•]|(\d{1,3})\.)[ \t]+(?=\S)/

/** A long text, as it is written. */
export function linesOf(text: string, marks?: readonly Mark[]): Line[] {
  const tidy = tidyMarks(text, marks)
  let next = 0
  return text.split('\n').map((line) => {
    const start = next
    next += line.length + 1
    const { 0: before = '', 1: number } = item.exec(line) ?? []
    return {
      kind: before === '' ? 'text' : number === undefined ? 'dots' : 'numbers',
      number: Number(number ?? 1),
      runs: asWritten(line.slice(before.length), start + before.length, tidy),
    }
  })
}

/** What goes before each line of a list, to write it. */
export const dashOf = ({ kind, number }: Pick<Line, 'kind' | 'number'>): string =>
  kind === 'text' ? '' : kind === 'dots' ? '- ' : `${number}. `

/** Several lines that go together: of text, or of a list. */
export interface Paragraph {
  kind: LineKind
  /** The number of the first one, in a list that has them. */
  first: number
  lines: Run[][]
}

/** A long text, to see it. A blank line is only to put another paragraph after it. */
export const paragraphsOf = (text: string, marks?: readonly Mark[]): Paragraph[] =>
  paragraphsIn(linesOf(text, marks))

export function paragraphsIn(all: Line[]): Paragraph[] {
  const paragraphs: Paragraph[] = []
  let open: Paragraph | undefined
  for (const { kind, number, runs } of all) {
    const isBlank = runs.every((run) => run.text.trim() === '')
    if (isBlank) open = undefined
    else if (open?.kind === kind) open.lines.push(runs.flatMap(withLinks))
    else {
      open = { kind, first: number, lines: [runs.flatMap(withLinks)] }
      paragraphs.push(open)
    }
  }
  return paragraphs
}

/** As it is read aloud: the dash of a list is not a word. */
export const withoutDashes = (text: string): string => text.replace(/^[-•][ \t]+(?=\S)/gm, '')
