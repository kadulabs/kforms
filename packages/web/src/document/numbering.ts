import { inFont, plainText } from './line.ts'
import { type Element, elementsIn, find } from './xml.ts'

/** A list that Word numbers by itself: what is seen before each paragraph is nowhere in it. */
interface Level {
  format: string
  /** Such as `%1.%2)`. */
  text: string
  start: number
  indent: number
}

export interface Numbering {
  /** What is seen before the next paragraph of a list, and how far it is from the margin. */
  next(list: string, level: number): { mark: string; indent: number } | undefined
}

const valueOf = (element: Element | undefined) => element?.attributes['w:val']

export function readNumbering(root: Element | undefined): Numbering {
  const parts = root ? elementsIn(root) : []
  const byId = (name: string, id: string) =>
    new Map(parts.filter((part) => part.name === name).map((part) => [part.attributes[id], part]))
  const models = byId('w:abstractNum', 'w:abstractNumId')
  const lists = byId('w:num', 'w:numId')
  /** The lists that have the same model go on counting. */
  const counts = new Map<string, number[]>()

  const levelsOf = (list: string): Map<number, Level> => {
    const own = lists.get(list)
    const model = models.get(valueOf(find(own, 'w:abstractNumId')))
    const changes = own ? elementsIn(own).filter(({ name }) => name === 'w:lvlOverride') : []
    const changed = changes.flatMap((change) => elementsIn(change).filter(({ name }) => name === 'w:lvl'))
    const starts = new Map(
      changes.map((change) => [change.attributes['w:ilvl'], valueOf(find(change, 'w:startOverride'))]),
    )
    const all = [...(model ? elementsIn(model) : []), ...changed].filter(({ name }) => name === 'w:lvl')
    return new Map(all.map((level) => [Number(level.attributes['w:ilvl']), levelOf(level, starts)]))
  }

  return {
    next(list, at) {
      const levels = levelsOf(list)
      const level = levels.get(at)
      if (!level) return undefined
      const model = valueOf(find(lists.get(list), 'w:abstractNumId')) ?? list
      const hasOwnStart = elementsIn(lists.get(list)!).some(({ name }) => name === 'w:lvlOverride')
      const key = hasOwnStart ? `${model}/${list}` : model
      const before = counts.get(key) ?? []
      const now = Array.from({ length: at + 1 }, (_, index) => {
        const start = levels.get(index)?.start ?? 1
        return index < at ? (before[index] ?? start) : (before[index] ?? start - 1) + 1
      })
      // What is deeper begins again.
      counts.set(key, now)
      const mark =
        level.format === 'bullet'
          ? level.text
          : level.format === 'none'
            ? ''
            : level.text.replaceAll(/%(\d)/g, (_, which: string) => {
                const index = Number(which) - 1
                return numberAs(levels.get(index)?.format ?? 'decimal', now[index] ?? 1)
              })
      return { mark, indent: level.indent }
    },
  }
}

function levelOf(level: Element, starts: Map<string | undefined, string | undefined>): Level {
  const { attributes } = find(level, 'w:pPr', 'w:ind') ?? { attributes: {} as Record<string, string> }
  const font = find(level, 'w:rPr', 'w:rFonts')?.attributes['w:ascii'] ?? ''
  const text = inFont(valueOf(find(level, 'w:lvlText')) ?? '', font)
  const format = valueOf(find(level, 'w:numFmt')) ?? 'decimal'
  return {
    format,
    // The «o» of Courier New is a small circle.
    text: format === 'bullet' && (font.startsWith('Courier') || !plainText(text)) ? '•' : text,
    start: Number(starts.get(level.attributes['w:ilvl']) ?? valueOf(find(level, 'w:start')) ?? 1),
    indent: Number(attributes['w:left'] ?? attributes['w:start'] ?? 0) / 20,
  }
}

const romans = [
  [10, 'x'],
  [9, 'ix'],
  [5, 'v'],
  [4, 'iv'],
  [1, 'i'],
] as const

function numberAs(format: string, value: number): string {
  if (format.endsWith('Letter')) {
    const letter = String.fromCodePoint(97 + ((value - 1) % 26))
    return format.startsWith('upper') ? letter.toUpperCase() : letter
  }
  if (format.endsWith('Roman')) {
    let [rest, written] = [value, '']
    for (const [amount, letters] of romans) for (; rest >= amount; rest -= amount) written += letters
    return format.startsWith('upper') ? written.toUpperCase() : written
  }
  return `${value}`
}
