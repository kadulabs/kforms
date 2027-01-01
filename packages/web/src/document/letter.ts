import {
  everyPage,
  type Form,
  type Letter,
  type Mark,
  questionsOf,
  type Run,
  statesToPut,
  tidyMarks,
  writeDatum,
} from '@kaduforms/core'
import { datumsFor, gapsIn } from './gaps.ts'
import { type Line, type Piece, room, runsIn, type Table } from './line.ts'
import { takeMark } from './marks.ts'
import { titleFrom } from './understand.ts'

// A document that somebody already has, such as an authorization, as one that the form writes with each submission: what it says stays as
// it is, and in its gaps goes what has been answered, where it is clear.

const longestTitle = 100
/** In letters: a longer one is a paragraph, with room around it. */
const shortLine = 60

const textOf = (runs: Run[]) => runs.map(({ text }) => text).join('')

/** The part of a line from one letter to another. */
function cut(runs: Run[], from: number, to = Number.POSITIVE_INFINITY): Run[] {
  let at = 0
  return runs.flatMap((run) => {
    const start = at
    at += run.text.length
    const text = run.text.slice(Math.max(0, from - start), Math.max(0, to - start))
    return text ? [{ ...run, text }] : []
  })
}

interface Read {
  runs: Run[]
  heading?: number | undefined
}

/** Without what there is at its sides, and with one space where there were several. */
function readLine({ text, heading, isStrong }: Line): Read {
  const runs = runsIn(text.replaceAll('\t', ' '))
  const isBold = (isStrong || heading !== undefined) && !runs.some(({ bold }) => bold)
  const whole = textOf(runs)
  const from = whole.length - whole.trimStart().length
  return {
    runs: cut(runs, from, whole.trimEnd().length).map((run) => ({ ...run, ...(isBold && { bold: true }) })),
    ...(heading !== undefined && { heading }),
  }
}

const isBlankCell = (cell: Line[]) => cell.every(({ text }) => textOf(runsIn(text)).trim() === '')
/** Each row in a line: a name and what goes with it, or all that it has. */
function rowsOf({ rows }: Table): Read[] {
  return [
    { runs: [] },
    ...rows.flatMap((row): Read[] => {
      const cells = row.map((cell) =>
        isBlankCell(cell)
          ? [{ text: room }]
          : cell.flatMap((line, at) => [...(at > 0 ? [{ text: ' ' }] : []), ...readLine(line).runs]),
      )
      // A row only with room is to write by hand as many as there are.
      if (row.every(isBlankCell)) return []
      const runs = cells.flatMap((cell, at) => {
        const before = textOf(cells[at - 1] ?? [])
        const isName = at % 2 === 1 && row.length % 2 === 0
        const between = at === 0 ? '' : !isName ? ' · ' : /[:.?]$/.test(before) ? ' ' : ': '
        return [...(between ? [{ text: between }] : []), ...cell]
      })
      return [{ runs }]
    }),
    { runs: [] },
  ]
}

/** With the dash of the lists of a long text. A letter, or a square, is as it was. */
function withDash({ runs, heading }: Read): Read {
  const text = textOf(runs)
  const { mark, rest } = takeMark(text)
  if (!mark || !rest) return { runs, heading }
  const own = mark.kind === 'bullet' ? '- ' : /^\d{1,3}[.)]\s/.test(text) ? `${mark.value}. ` : undefined
  return own === undefined
    ? { runs, heading }
    : { runs: [{ text: own }, ...cut(runs, text.length - rest.length)], heading }
}

const isInCapitals = (text: string) => /\p{Lu}{3}/u.test(text) && text === text.toUpperCase()

/** What is above everything and looks like its name. */
function titleAt(lines: Read[]): number {
  const marked = lines.findIndex(({ heading }) => heading === 0)
  if (marked >= 0) return marked
  const above = lines.filter(({ runs }) => runs.length > 0).slice(0, 5)
  const found = above.find(({ runs, heading }) => {
    const text = textOf(runs)
    const isNamed = heading !== undefined || isInCapitals(text) || runs.every(({ bold }) => bold)
    return isNamed && text.length <= longestTitle && !/[.;:,]$/.test(text) && gapsIn(text).length === 0
  })
  return found ? lines.indexOf(found) : -1
}

/** In what is not blank there can be a blank line only where one goes better: if the document has none, between its paragraphs. */
function withRoom(lines: Read[]): Read[] {
  const isBlank = ({ runs }: Read) => runs.length === 0
  const isList = ({ runs }: Read) => /^(?:-|\d{1,3}\.)\s/.test(textOf(runs))
  const isLong = ({ runs }: Read) => textOf(runs).length > shortLine
  return lines.flatMap((line, at) => {
    const before = lines[at - 1]
    if (!before) return isBlank(line) ? [] : [line]
    if (isBlank(line)) return isBlank(before) || lines.slice(at).every(isBlank) ? [] : [line]
    if (isBlank(before)) return [line]
    const isApart =
      line.heading !== undefined ||
      isList(line) !== isList(before) ||
      (!isList(line) && (isLong(line) || isLong(before)))
    return isApart ? [{ runs: [] }, line] : [line]
  })
}

/** What comes after a datum that is already written with it, such as its «euros». */
function unitAfter(form: Form, id: string, after: string): string {
  const { unit } = questionsOf(everyPage(form)).find((question) => question.id === id) as { unit?: string }
  if (!unit) return ''
  const written = unit === '€' ? /^\s*(?:€|euros?\b)/i.exec(after) : undefined
  const [same] = written ?? /^\s*[\p{L}%]+/u.exec(after) ?? ['']
  return written || same.trim().toLowerCase() === unit.toLowerCase() ? same : ''
}

/** With all its room, as it is written in the editor. What it has already is not lost. */
const dayByHand = (written: string) =>
  /^\d|\d$/.test(written) ? written : /[/-]/.test(written) ? '__/__/____' : '__ de ________ de 20__'

const acceptedIn = (form: Form): string[] =>
  statesToPut(form).flatMap(({ kind, id }) => (kind === 'accepted' ? [id] : []))

export interface FoundLetter {
  letter: Pick<Letter, 'title' | 'text' | 'format' | 'forStates'>
  /** How many data have been put in it. */
  data: number
}

export function letterFrom(pieces: readonly Piece[], name: string, form: Form): FoundLetter {
  const all = pieces.flatMap((piece): Read[] => ('rows' in piece ? rowsOf(piece) : [readLine(piece)]))
  const at = titleAt(all)
  const title = at < 0 ? titleFrom(name) : textOf(all[at]!.runs)
  const lines = withRoom(all.filter((_, index) => index !== at).map(withDash))
  const datumFor = datumsFor(form)
  let data = 0
  const filled = lines.map(({ runs, heading }): Run[] => {
    const text = textOf(runs)
    let done = 0
    const next = gapsIn(text).flatMap((gap): Run[] => {
      const datum = datumFor(gap, { before: text.slice(done, gap.from), after: text.slice(gap.to) })
      if (datum) data += 1
      const start = done
      done = gap.to
      const { underline: _underline, ...look } = cut(runs, gap.from, gap.to)[0]!
      const written = datum
        ? writeDatum(datum)
        : gap.name
          ? `[${gap.name}]`
          : gap.isDay
            ? dayByHand(text.slice(gap.from, gap.to))
            : room
      // Its unit is already written with it.
      if (datum && 'question' in datum) done += unitAfter(form, datum.question, text.slice(gap.to)).length
      return [...cut(runs, start, gap.from), { ...look, text: written }]
    })
    const line = [...next, ...cut(runs, done)]
    return heading === undefined ? line : line.map((run) => ({ ...run, size: 'large' as const }))
  })
  const marks: Mark[] = []
  let text = ''
  for (const [index, runs] of filled.entries()) {
    if (index > 0) text += '\n'
    for (const { text: own, ...look } of runs) {
      marks.push({ from: text.length, to: text.length + own.length, ...look })
      text += own
    }
  }
  const tidy = tidyMarks(text, marks)
  return {
    letter: {
      title,
      text,
      ...(tidy.length > 0 && { format: { text: tidy } }),
      // It is signed on the day in which it is accepted: until then there is nothing to read.
      ...(text.includes(writeDatum({ submission: 'since' })) && { forStates: acceptedIn(form) }),
    },
    data,
  }
}
