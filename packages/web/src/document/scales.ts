import { circle, square } from './line.ts'
import type { Scale } from './guess.ts'
import { bare } from './words.ts'

const longestEnd = 60
const named = (text = '') => {
  const clean = text.replaceAll(/^[\s"'«(=:–—-]+|[\s"'».,;:)–—-]+$/g, '')
  return /\p{L}/u.test(clean) && clean.length <= longestEnd
    ? clean.charAt(0).toUpperCase() + clean.slice(1)
    : undefined
}

const scaleWith = (min: number, max: number, low?: string, high?: string): Scale => {
  const ends = { low: named(low), high: named(high) }
  return { min, max, ...(ends.low && { low: ends.low }), ...(ends.high && { high: ends.high }) }
}

const month = /^\s*de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|sep|octubre|noviembre|diciembre)/

/** The scale of a sentence, such as «from 1 to 5, where 1 is “not at all” and 5 “a lot”». */
export function scaleIn(text: string): Scale | undefined {
  // With as many letters as the text, to know what goes after.
  const plain = bareLetters(text)
  const range =
    /\b(?:del?|entre|from|between|escala)\s+(?:el |la |de )?([01])\s*(?:-|–|al?|y|to|and|hasta|i)\s*(?:el |la )?(\d{1,3})\b/.exec(
      plain,
    ) ?? /[([]\s*([01])\s*(?:-|–|—|a|al)\s*(\d{1,2})\s*[)\]]/.exec(plain)
  const ends =
    /\b([01])\s*(?:=|:|es|significa|equivale a|is|means|\()\s*([^\d]{2,60}?)[),;.]*\s*(?:,|;|y|e|i|a|al|and|to|\.|–|-)?\s*(?:el |que )?\b(\d{1,2})\s*(?:=|:|es|significa|equivale a|is|means|\(|,)?\s*([^\d]{2,60}?)(?=[).;,]|$)/.exec(
      plain,
    )
  if (range) {
    const [min, max] = [Number(range[1]), Number(range[2])]
    const after = plain.slice(range.index + range[0].length)
    if (max <= min || max > 100 || month.test(after)) return undefined
    const isSame = ends && Number(ends[1]) === min && Number(ends[3]) === max
    return isSame ? scaleWith(min, max, ...endsIn(text, ends)) : scaleWith(min, max)
  }
  if (!ends) return undefined
  const [min, max] = [Number(ends[1]), Number(ends[3])]
  return max >= 3 && max <= 10 ? scaleWith(min, max, ...endsIn(text, ends)) : undefined
}

/** As they were written. */
function endsIn(text: string, found: RegExpExecArray): [string, string] {
  const low = found.index + found[0].indexOf(found[2]!, 1)
  const high = found.index + found[0].lastIndexOf(found[4]!)
  return [text.slice(low, low + found[2]!.length), text.slice(high, high + found[4]!.length)]
}

const bareLetters = (text: string) =>
  [...text.normalize('NFC')]
    .map((letter) => bare(letter) || letter)
    .join('')
    .toLowerCase()

/** The scale of a line that only has its numbers, with what the first and the last one mean: `Bad 1 2 3 4 5 Good`. */
export function scaleOfLine(line: string): Scale | undefined {
  const plain = line.replaceAll(new RegExp(`[${square}${circle}|\\t]|\\[\\s*\\]|\\(\\s*\\)`, 'g'), ' ')
  const [, low = '', numbers = '', high = ''] =
    /^(\D*?)((?:\b\d{1,2}\b[\s.,;/–—-]*){3,})(\D*)$/.exec(plain.trim()) ?? []
  const values = numbers.match(/\d+/g)?.map(Number) ?? []
  const [first = -1] = values
  if (first > 1 || values.length < 3 || !values.every((value, at) => value === first + at)) return undefined
  if (low.length > longestEnd || high.length > longestEnd || /\?/.test(low)) return undefined
  // «Not used» is not the least of the scale.
  const isApart = /^(?:si|no|ns)\b/.test(bare(low))
  return scaleWith(first, values.at(-1)!, isApart ? '' : low, high)
}

/** The scale of some options, such as `1 (nothing)`, `2`, `3` and `4 (a lot)`. If more of them mean something, they are options. */
export function scaleOfOptions(options: string[]): Scale | undefined {
  const read = options.map((option) => /^(\d{1,2})\b[\s.:=(–—-]*(.*?)\)?$/.exec(option.trim()))
  if (read.length < 3 || !read.every(Boolean)) return undefined
  const values = read.map((found) => Number(found![1]))
  const names = read.map((found) => found![2]!)
  if (values[0]! > 1 || !values.every((value, at) => value === values[0]! + at)) return undefined
  if (names.slice(1, -1).some(Boolean)) return undefined
  return scaleWith(values[0]!, values.at(-1)!, names[0], names.at(-1))
}
