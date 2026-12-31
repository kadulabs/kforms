import { circle, square } from './line.ts'

/** What goes before a line in a list. */
export interface Mark {
  kind: 'number' | 'letter' | 'bullet' | 'square' | 'circle'
  /** Its place: 1 for `a)`. The last number of `2.1`. */
  value: number
  /** The ones of the same list have the same: `2.1.` is `n.n.` */
  style: string
}

const patterns: [Mark['kind'], RegExp][] = [
  ['square', new RegExp(String.raw`^(?:${square}|\[\s{0,3}[xX]?\s{0,3}\])\s*`)],
  ['circle', new RegExp(String.raw`^(?:${circle}|\(\s{0,4}\))\s*`)],
  // `P3.` and «Pregunta 3:». What has a number and no sign after it is not in a list: «3 años».
  [
    'number',
    /^(?:(?:pregunta|question|p|q)\s?\.?\s?)?(\d{1,3}(?:\.\d{1,2}){0,3})\s?(?:\.\s?[-–—]|[.)\]:]|[ºª°]\)?\s?[-–—.]?|\s?[-–—](?=\s*\D))\s*(?!\d)/i,
  ],
  ['number', /^(\d{1,2}(?:\.\d{1,2}){1,3})\s+(?!\d)/],
  ['letter', /^\(?([a-z])\s?(?:\.\s?[-–—]\s*|[)\]]\s*|\.\s+)(?=\S)/i],
  ['bullet', /^(?:[•◦‣▪▫·∙●■♦➢✓]\s*|[-–—]\s*(?=[\p{L}¿"«(])|o\s+(?=[\p{Lu}\d¿]))/u],
]

/** The mark of a line, and what goes after it. */
export function takeMark(text: string): { mark?: Mark; rest: string } {
  for (const [kind, pattern] of patterns) {
    const found = pattern.exec(text)
    if (!found) continue
    const rest = text.slice(found[0].length).trim()
    const [written, name = ''] = found
    // «1º curso» and «A. Pérez» are not in a list, but nothing else says it.
    if (kind === 'number' && /[ºª°]\s*$/.test(written)) continue
    const numbers = name.split('.').map(Number)
    const value =
      kind === 'number' ? numbers.at(-1)! : kind === 'letter' ? name.toLowerCase().codePointAt(0)! - 96 : 0
    const style =
      kind === 'number'
        ? `${numbers.map(() => 'n').join('.')}${/[^\s\d]?\s*$/.exec(written)![0]}`
        : kind === 'letter'
          ? `${name === name.toLowerCase() ? 'a' : 'A'}${written.trim().slice(1)}`
          : kind
    return { mark: { kind, value, style: style.trim() }, rest }
  }
  return { rest: text }
}

/** «I.», «IV.»: they number the parts, not the questions. */
export const isRoman = (text: string) => /^(?:I{1,3}|IV|VI{0,3}|IX|XI{0,3})\s?[.)-]\s*\S/.test(text)

const oneMark = String.raw`${square}|${circle}|\[\s{0,3}\]|\(\s{0,4}\)`

/** Several options in one line, such as `☐ Yes ☐ No` or `Yes ☐ No ☐`. What goes before them is another line. */
export function splitMarked(text: string): string[] {
  const marks = [...text.matchAll(new RegExp(oneMark, 'g'))]
  if (marks.length === 0) return [text]
  const isAfter = new RegExp(`(?:${oneMark})\\s*$`).test(text) && !new RegExp(`^(?:${oneMark})`).test(text)
  if (isAfter) {
    const [mark] = marks[0]!
    const options = text.split(new RegExp(oneMark)).map((each) => each.trim())
    const [, before = '', first = ''] = /^(.*[?:\t])?(.*)$/s.exec(options[0]!)!
    return [
      before.trim(),
      ...[first, ...options.slice(1)].filter(Boolean).map((each) => `${mark} ${each}`),
    ].filter(Boolean)
  }
  const starts = marks.map(({ index }) => index)
  return [text.slice(0, starts[0]), ...starts.map((start, at) => text.slice(start, starts[at + 1]))]
    .map((each) => each.trim())
    .filter(Boolean)
}

/** `a) North  b) South`: from the first letter on, each one is another line. */
export function splitLettered(text: string): string[] {
  const starts: number[] = []
  for (let from = 0; ;) {
    const letter = String.fromCodePoint(97 + starts.length)
    const found = new RegExp(String.raw`(?:^|\s)(?=${letter}\s?[).]\s?\S)`, 'i').exec(text.slice(from))
    if (!found) break
    starts.push(from + found.index)
    from += found.index + 2
  }
  if (starts.length < 2) return [text]
  return [text.slice(0, starts[0]), ...starts.map((start, at) => text.slice(start, starts[at + 1]))]
    .map((each) => each.trim())
    .filter(Boolean)
}
