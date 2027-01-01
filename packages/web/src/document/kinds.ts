import type { Doubt, Guess, GuessedOption, Kind, Scale } from './guess.ts'
import { mostColumns } from '@kaduforms/core'
import { room } from './line.ts'
import { scaleOfOptions } from './scales.ts'
import type { Found } from './understand.ts'
import * as words from './words.ts'

/** What a question seems to be. More than one, if it has sentences that cannot go in a table. */
export function decide(found: Found): Guess[] {
  // A box that is alone is checked or not.
  const [only, ...others] = found.options
  if (only !== undefined && others.length === 0) {
    const { label } = readOption(only)
    const phrase = words.bare(label)
    const isRequired = words.accepts.test(phrase)
    const box = { kind: 'consent', label, ...(isRequired && { isRequired }) } as const
    // What is before has its own room to be answered: it is another question.
    if (found.rooms > 0) return [...decide({ ...found, options: [] }), box]
    const help = [found.label, ...found.hints].filter(Boolean).join('\n')
    if (found.isAlone || isRequired || words.permits.test(phrase)) return [{ ...box, ...(help && { help }) }]
  }
  const said = [found.label, ...found.hints].map(words.bare)
  const jumps = found.options.some((option) => words.jump.test(option))
  const options = withoutRepeated(found.options.map(readOption))
  const isConditional = jumps || said.some((text) => words.condition.test(text))
  const base = { label: found.label.replace(/\s*:$/, ''), ...(found.isRequired && { isRequired: true }) }
  const guess = (kind: Kind, more: Partial<Guess> = {}, doubt?: Doubt): Guess[] => {
    const why = [
      countOf(found.label) > 1 && ('two-questions' as const),
      isConditional && ('condition' as const),
      doubt,
      !found.isClear && ('label' as const),
    ].find(Boolean)
    const help = found.hints.filter((hint) => !isAlreadySaid(hint, kind)).join('\n')
    return [{ kind, ...base, ...(help && { help }), ...more, ...(why && { doubt: why }) }]
  }

  if (found.grid) {
    const { rows, columns } = found.grid
    const scale = scaleOfOptions(columns)
    if (columns.length <= mostColumns)
      return guess('matrix', { rows, options: columns.map((label) => ({ label })) }, 'table')
    return each(rows, found, (label) =>
      scale
        ? { kind: kindOfScale(scale, label), label, scale }
        : { kind: 'choice', label, options: columns.map(toOption) },
    )
  }

  const all = said.join('\n')
  const scale = scaleOfOptions(found.options) ?? found.scale
  if (scale && options.length > 0 && scale === found.scale) {
    // `Rate from 1 to 5:`, and what has to be rated.
    const rows = options.map(({ label }) => label)
    const levels = Array.from({ length: scale.max - scale.min + 1 }, (_, at) => scale.min + at)
    const columns = levels.map((level) => ({ label: nameOfLevel(level, scale) }))
    if (!words.order.test(all) && rows.length > 1)
      return columns.length <= mostColumns
        ? guess('matrix', { rows, options: columns }, 'rows')
        : each(rows, found, (label) => ({ kind: kindOfScale(scale, label), label, scale }))
  } else if (scale) return guess(kindOfScale(scale, words.bare(found.label)), { scale })

  if (options.length > 0) {
    const most = mostIn(all)
    const own = { options, ...(most && { most }) }
    if (isYesOrNo(options)) return guess('yes-no')
    if (options.every(({ label }) => words.partOfDay.test(words.bare(label)))) return guess('date')
    if (words.order.test(all)) return guess('ranking', { options })
    if (words.several.test(all) || options.length === 1) return guess('choices', own)
    if (found.mark === 'circle' || words.single.test(all) || areExclusive(options))
      return guess('choice', own)
    if (found.mark !== 'square' && words.exclusive.test(said[0]!)) return guess('choice', own)
    return guess(
      /\bcuales\b/.test(said[0]!) && found.mark === 'square' ? 'choices' : 'choice',
      own,
      'several',
    )
  }
  return withoutOptions(found, said[0]!, guess)
}

function withoutOptions(
  { label, rooms, hasRoomForDate, isClear }: Found,
  plain: string,
  guess: (kind: Kind, more?: Partial<Guess>, doubt?: Doubt) => Guess[],
): Guess[] {
  // Of several questions, what is answered is the last one.
  const last = words.bare(label.slice(Math.max(0, label.lastIndexOf('¿'))))
  const asks = plain.includes('?')
  if (words.aFile.test(plain)) return guess('file')
  if (words.email.test(plain) && (!asks || words.asksToWrite.test(plain)) && plain.length < 120)
    return guess('email')
  const [ofSomebody] = words.ofSomebody.find(([, name]) => name.test(last)) ?? []
  if (ofSomebody && (!asks || words.asksToWrite.test(last)) && last.length < 60 && !words.andMore.test(last))
    return guess(ofSomebody)
  if (hasRoomForDate || words.date.test(last)) return guess('date')
  if (words.time.test(last)) return guess('time')
  if (words.amount.test(last)) return guess('number')
  if (rooms > 1) return guess('long-text')
  if (asks && rooms === 0 && !words.interrogative.test(last) && !/\bo\b/.test(last))
    return guess('yes-no', {}, 'no-answers')
  if (words.long.test(last)) return guess('long-text')
  if (words.short.test(last) || rooms === 1) return guess('text')
  return guess(asks || !isClear ? 'long-text' : 'text')
}

/** A question for each sentence, after what is said of all of them. */
function each(rows: string[], { label, hints, isRequired }: Found, of: (row: string) => Guess): Guess[] {
  const said = [label, ...hints].filter(Boolean).join('\n')
  const questions = rows.map((row) => ({ ...of(row), ...(isRequired && { isRequired }) }))
  return said ? [{ kind: 'note', label: said }, ...questions] : questions
}

const countOf = (text: string) => text.match(/\?/g)?.length ?? 0

const toOption = (label: string): GuessedOption => ({ label })

function readOption(text: string): GuessedOption {
  const clean = text
    .replaceAll(room, ' ')
    .replace(words.jump, '')
    .replace(/[\s.,;:]+$/, '')
    .trim()
  const plain = words.bare(clean)
  const hasRoom = text.includes(room) || /:\s*$/.test(text)
  const asksWhich = words.other.test(plain) && (hasRoom || words.whichOne.test(plain))
  const label = asksWhich ? clean.replace(/\s*[(:,].*$/s, '') : clean
  return { label: label || clean, ...(asksWhich && { asksWhich }) }
}

const withoutRepeated = (options: GuessedOption[]) => [
  ...new Map(
    options.filter(({ label }) => label).map((option) => [words.bare(option.label), option]),
  ).values(),
]

const isYesOrNo = (options: GuessedOption[]) => {
  const [first = '', second = '', ...more] = options.map(({ label }) => words.bare(label))
  return (
    more.length === 0 &&
    ((words.yes.test(first) && words.no.test(second)) || (words.no.test(first) && words.yes.test(second)))
  )
}

/** Yes and no with something else, how much, or how often: nobody marks two. */
const areExclusive = (options: GuessedOption[]) => {
  const labels = options.map(({ label }) => words.bare(label))
  return (
    (labels.some((label) => /^(?:si|yes)\b/.test(label)) && labels.some((label) => /^no\b/.test(label))) ||
    labels.filter((label) => /\d/.test(label)).length >= labels.length - 1 ||
    labels.filter((label) =>
      /^(?:muy|bastante|poco|nada|mucho|algo|siempre|nunca|a veces|casi|totalmente|regular)\b/.test(label),
    ).length > 1
  )
}

function kindOfScale({ min, max }: Scale, plain: string): Kind {
  if (words.amount.test(plain)) return 'number'
  if (min === 0 && max === 10 && words.recommend.test(plain)) return 'nps'
  return min === 1 && max <= 10 ? 'rating' : 'number'
}

const nameOfLevel = (level: number, { min, max, low, high }: Scale) => {
  const name = level === min ? low : level === max ? high : undefined
  return name ? `${level} (${name.charAt(0).toLowerCase()}${name.slice(1)})` : `${level}`
}

const numbers: Record<string, number> = {
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
}

/** The most that can be marked. */
function mostIn(plain: string): number | undefined {
  const found = /(?:maximo|como mucho|hasta|maxim|up to)(?: de)? (\d|\w+)\b/.exec(plain)?.[1]
  return found ? (numbers[found] ?? (Number(found) || undefined)) : undefined
}

/** Who answers already reads it: it is not written again. */
function isAlreadySaid(hint: string, kind: Kind): boolean {
  const plain = words.bare(hint)
  if (hint.length > 120) return false
  if (kind === 'choices') return words.several.test(plain)
  if (kind === 'choice') return words.single.test(plain)
  return false
}
