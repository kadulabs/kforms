import { circle, type Line, type Piece, plainText, room, square } from './line.ts'
import { takeMark } from './marks.ts'

// A PDF only knows where each letter is. Its lines, paragraphs, titles and tables are what a person sees in them.

/** Some letters together, in points from the top left of the page. */
export interface Text {
  text: string
  x: number
  /** Where the letters rest. */
  y: number
  width: number
  size: number
  isBold: boolean
}

/** Something to fill in, of a PDF that can be filled in. */
export interface Field {
  kind: 'text' | 'long-text' | 'square' | 'circle' | 'list'
  x: number
  /** Its middle. */
  y: number
  width: number
  options?: string[]
}

export interface PageContent {
  height: number
  texts: Text[]
  fields: Field[]
}

/** What goes together in a line: in a table, a cell. */
interface Segment {
  text: string
  x: number
  right: number
}

interface Row {
  segments: Segment[]
  /** The same, with less room between them: the answers of a table can be almost together. */
  cells: Segment[]
  y: number
  size: number
  isStrong: boolean
  page: number
  /** What can be chosen in it. */
  options: string[]
}

const median = (values: number[], usual = 0) =>
  values.toSorted((one, other) => one - other)[Math.floor(values.length / 2)] ?? usual

/** In a form, what has room to write is a question by itself; to keep the document, it is one more line of its paragraph. */
export function readLayout(pages: readonly PageContent[], { isToKeep = false } = {}): Piece[] {
  const all = pages.map((page, at) => columnsOf(page).flatMap((column) => rowsOf(column, at)))
  const rows = withoutMargins(all, pages)
  const size = usualSize(rows)
  const step = median(
    rows.flatMap((row, at) => {
      const before = rows[at - 1]
      const own = before && before.page === row.page ? row.y - before.y : 0
      return own > row.size * 0.8 && own < row.size * 3 ? [own / row.size] : []
    }),
    1.2,
  )
  const [left, right] = [Math.min(...rows.map(leftOf)), Math.max(0, ...rows.map(rightOf))]
  const measures = { size, step, right, width: right - left, sizes: titleSizes(rows, size), isToKeep }
  const pieces: Piece[] = []
  for (let at = 0; at < rows.length;) {
    const table = tableAt(rows, at, measures)
    if (table) {
      pieces.push({ rows: table.rows })
      at += table.length
      continue
    }
    const { line, length } = paragraphAt(rows, at, measures)
    if (at > 0 && isApart(rows[at - 1]!, rows[at]!, measures)) pieces.push({ text: '' })
    pieces.push(line, ...rows.slice(at, at + length).flatMap(({ options }) => options.map(toMark)))
    at += length
  }
  return pieces
}

const toMark = (option: string): Line => ({ text: `${circle} ${plainText(option)}` })

interface Measures {
  size: number
  /** From a line to the next one, in letters. */
  step: number
  right: number
  width: number
  /** The ones of the titles, from the biggest one. */
  sizes: number[]
  isToKeep: boolean
}

const rightOf = ({ segments }: Row) => segments.at(-1)?.right ?? 0
const leftOf = ({ segments }: Row) => segments[0]?.x ?? 0
const textOf = ({ segments }: Row) => segments.map(({ text }) => text).join('\t')

// ------------------------------------------------------------------ The rows of a page

/** How far two things can be and be together, and how far they have to be to be apart, in letters. */
const [near, apart, far] = [0.15, 0.5, 1.8]

const lettersOf = (list: Text[]) => list.reduce((total, { text }) => total + text.length, 0)

/** A page with two columns is read as two. Nothing crosses from one to the other, and both have a lot to read. */
function columnsOf(page: PageContent): PageContent[] {
  const texts = page.texts.filter(({ text }) => text.trim())
  const left = Math.min(...texts.map(({ x }) => x))
  const right = Math.max(...texts.map(({ x, width }) => x + width))
  const middle = (left + right) / 2
  const starts = texts
    .filter(({ x }) => Math.abs(x - middle) < (right - left) * 0.12)
    .map(({ x }) => Math.round(x))
  const gutter = median(starts, middle) - 4
  const [before, after] = [texts.filter(({ x }) => x < gutter), texts.filter(({ x }) => x >= gutter)]
  const isDivided =
    before.every(({ x, width }) => x + width < gutter) &&
    Math.min(lettersOf(before), lettersOf(after)) > mostInTable
  if (!isDivided) return [page]
  return [before, after].map((own, at) => ({
    ...page,
    texts: own,
    fields: page.fields.filter(({ x }) => (at === 0 ? x < gutter : x >= gutter)),
  }))
}
/** The second column of a table has fewer letters than the one of a page. */
const mostInTable = 600

function rowsOf({ texts, fields }: PageContent, page: number): Row[] {
  const found: { y: number; texts: Text[] }[] = []
  // They can be in any order in the file.
  for (const text of texts.toSorted((one, other) => one.y - other.y || one.x - other.x)) {
    if (!text.text.trim()) continue
    const row = found.findLast(
      ({ y, texts: others }) =>
        Math.abs(y - text.y) < text.size * 0.4 &&
        others.every(({ x, width }) => x + width <= text.x + 2 || text.x + text.width <= x + 2),
    )
    if (row) row.texts.push(text)
    else found.push({ y: text.y, texts: [text] })
  }
  const rows = found.map(({ y, texts: own }) => rowOf(own, y, page))
  for (const field of fields) addField(rows, field, page)
  return rows
}

/** What is at less than so many letters is the same thing. */
function together(texts: Text[], most: number): Segment[] {
  const segments: Segment[] = []
  for (const { text, x, width, size } of texts.toSorted((one, other) => one.x - other.x)) {
    const last = segments.at(-1)
    const gap = last ? x - last.right : Infinity
    if (!last || gap > size * most) segments.push({ text, x, right: x + width })
    else {
      const isJoined = gap < size * near && !text.startsWith(' ') && !last.text.endsWith(' ')
      last.text += isJoined ? text : ` ${text}`
      last.right = Math.max(last.right, x + width)
    }
  }
  return segments.map((segment) => ({ ...segment, text: plainText(segment.text) }))
}

function rowOf(texts: Text[], y: number, page: number): Row {
  const letters = texts.filter(({ text }) => /[\p{L}\d]/u.test(text))
  return {
    segments: together(texts, far),
    cells: together(texts, apart),
    y,
    size: Math.max(...texts.map(({ size }) => size)),
    isStrong: letters.length > 0 && letters.every(({ isBold }) => isBold),
    page,
    options: [],
  }
}

const marks = { text: room, 'long-text': `${room}\t${room}`, square, circle, list: '' }

/** A field goes in the row that is at its side, or in one of its own. */
function addField(rows: Row[], { kind, x, y, width, options = [] }: Field, page: number) {
  const segment = { text: marks[kind], x, right: x + width }
  const beside = rows.find((row) => Math.abs(row.y - row.size * 0.3 - y) < Math.max(5, row.size * 0.7))
  if (beside) {
    const at = beside.segments.findLastIndex((each) => each.x <= x) + 1
    beside.options.push(...options)
    if (segment.text) for (const each of [beside.segments, beside.cells]) each.splice(at, 0, segment)
    return
  }
  const own = { segments: [segment], cells: [segment], y: y + 4, size: 10, isStrong: false, page, options }
  const below = rows.findIndex((row) => row.y > own.y)
  rows.splice(below === -1 ? rows.length : below, 0, own)
}

/** Without what is repeated above and below every page, such as its number. */
function withoutMargins(all: Row[][], pages: readonly PageContent[]): Row[] {
  const nameOf = (row: Row) => textOf(row).replaceAll(/\d+/g, '#')
  const isInMargin = ({ y, page }: Row) => y < pages[page]!.height * 0.12 || y > pages[page]!.height * 0.9
  const places = Map.groupBy(all.flat(), nameOf)
  return all.flat().filter((row) => {
    // The same, in the same place.
    const times =
      places.get(nameOf(row))!.filter(({ y, page }) => page !== row.page && Math.abs(y - row.y) < 4).length +
      1
    const isRepeated = times > 1 && times > pages.length / 2
    if (!isRepeated && !isInMargin(row)) return true
    // The first time, a title that is repeated is the one of the document.
    const isFirst = row.page === 0 && row.y < pages[0]!.height / 2 && /\p{L}{3}/u.test(textOf(row))
    return isRepeated
      ? isFirst
      : !/^(?:p[aá]g\w*\.?\s*)?[-–\s]*\d{1,3}[-–\s]*(?:(?:de|\/)\s*\d+)?$/i.test(textOf(row))
  })
}

/** The one that most letters have. */
function usualSize(rows: Row[]): number {
  const letters = new Map<number, number>()
  for (const row of rows) {
    const size = Math.round(row.size * 2) / 2
    letters.set(size, (letters.get(size) ?? 0) + textOf(row).length)
  }
  return [...letters].toSorted((one, other) => other[1] - one[1])[0]?.[0] ?? 10
}

const titleSizes = (rows: Row[], size: number) =>
  [...new Set(rows.filter((row) => row.size > size * 1.12).map((row) => Math.round(row.size)))].toSorted(
    (one, other) => other - one,
  )

// ------------------------------------------------------------------ Paragraphs

/** With more room between them than between the lines of a paragraph. */
const isApart = (before: Row, row: Row, { step }: Measures) =>
  before.page === row.page && row.y - before.y > Math.max(before.size, row.size) * step * 1.45

/** A line, and the ones that go on with it because it did not fit. */
function paragraphAt(rows: Row[], at: number, measures: Measures): { line: Line; length: number } {
  const first = rows[at]!
  let text = textOf(first)
  let length = 1
  for (
    let next = rows[at + 1];
    next && goesOn(rows[at + length - 1]!, next, measures);
    next = rows[at + length]
  ) {
    text = /\p{L}-$/u.test(text) ? `${text.slice(0, -1)}${textOf(next)}` : `${text} ${textOf(next)}`
    length += 1
  }
  const level = measures.sizes.indexOf(Math.round(first.size))
  const isTitle = level !== -1 && first.size > measures.size * 1.12 && text.length < 200
  return {
    line: {
      text: plainText(text),
      indent: leftOf(first),
      ...(isTitle && { heading: level + 1 }),
      ...(first.isStrong && { isStrong: true }),
    },
    length,
  }
}

function goesOn(row: Row, next: Row, measures: Measures): boolean {
  const [before, after] = [textOf(row), textOf(next)]
  if (row.options.length > 0 || row.segments.length > 2 || next.segments.length > 1) return false
  if (Math.abs(row.size - next.size) > 0.6 || isApart(row, next, measures)) return false
  if (takeMark(after).mark || after.startsWith('¿')) return false
  if (`${before}${after}`.includes(room) && !measures.isToKeep) return false
  // A name and its line to write, and under it another one.
  if (before.endsWith(room) && !/^[\p{Ll}\d(,.;]/u.test(after)) return false
  if (row.isStrong !== next.isStrong && /[?:.]$/.test(before)) return false
  // The title of two lines is in the middle, and does not get to the margin.
  const isTitle =
    row.size > measures.size * 1.12 || (row.isStrong && next.isStrong && isInCapitals(before + after))
  if (isTitle && !/[?.:]$/.test(before) && (/^\p{Ll}/u.test(after) || widthOf(row) > measures.width * 0.6))
    return true
  const [word = ''] = after.split(/\s/)
  // As wide as its letters: almost half of its height each one.
  const isFull = rightOf(row) + (word.length + 1) * next.size * 0.5 > measures.right - 2
  return (
    (isFull && !/[?:]$/.test(before)) ||
    (/^\p{Ll}/u.test(after) && !/[.?:;]$/.test(before) && isUnfinished(before))
  )
}

const isInCapitals = (text: string) => !/\p{Ll}/u.test(text)
const widthOf = (row: Row) => rightOf(row) - leftOf(row)

/** It is in the middle of a sentence. */
const isUnfinished = (text: string) =>
  text.lastIndexOf('¿') > text.lastIndexOf('?') ||
  text.lastIndexOf('(') > text.lastIndexOf(')') ||
  (/[,\p{Ll}]$/u.test(text) && text.length > 60)

// ------------------------------------------------------------------ Tables

const middleOf = ({ x, right }: Segment) => (x + right) / 2
const isMark = ({ text }: Segment) => new RegExp(`^(?:[${square}${circle}]|\\d{1,2}|${room})$`).test(text)

/**
 * Some answers in a row, and under them, sentences at their left. What the sentences have under each answer is a mark, or nothing: the
 * lines of the table are not seen here.
 */
function tableAt(
  rows: Row[],
  at: number,
  { step }: Measures,
): { rows: Line[][][]; length: number } | undefined {
  // The answers can need more than one line.
  const head: Row[] = []
  for (const row of rows.slice(at, at + 4)) {
    if (row.page !== rows[at]!.page || !isOfHead(row, head)) break
    head.push(row)
  }
  const widest = head.toSorted((one, other) => other.cells.length - one.cells.length)[0]
  if (!widest) return undefined
  const left = Math.min(...rows.slice(at, at + head.length + 3).map(leftOf))
  const columns = widest.cells.filter(({ x }) => x > left + 40)
  if (columns.length < 3) return undefined
  const start = columns[0]!.x

  const body: { lines: Segment[]; y: number; marks: number }[] = []
  let length = head.length
  for (const row of rows.slice(at + head.length)) {
    const own = row.segments.filter(({ x }) => x < start - 8)
    const rest = row.cells.filter(({ x }) => x >= start - 8)
    const isPlaced = rest.every((each) => isMark(each) && columns.some((column) => isUnder(each, column)))
    const [sentence, ...more] = own
    if (
      !isPlaced ||
      more.length > 0 ||
      (sentence && sentence.right > start + 12) ||
      row.page !== rows[at]!.page
    )
      break
    const text = sentence?.text ?? ''
    if (text.endsWith('?') || (rest.length === 0 && text.endsWith(':'))) break
    const last = body.at(-1)
    // If the first one has no number, the one that has it is the next question.
    const isNumbered = takeMark(text).mark?.kind === 'number'
    if (isNumbered && rest.length === 0 && body[0] && !takeMark(body[0].lines[0]?.text ?? '').mark) break
    // After more room than between its sentences, the table has finished.
    const steps = body.slice(1).map(({ y }, index) => y - body[index]!.y)
    if (last && rest.length === 0 && steps.length > 0 && row.y - last.y > Math.max(...steps) * 1.6) break
    const isNear = !!last && row.y - last.y < row.size * Math.max(1.3, step * 1.05)
    // The marks can be a little higher or lower than the sentence.
    const isSame = isNear && (rest.length === 0 || last.marks === 0 || text === '') && !takeMark(text).mark
    if (last && isSame) {
      last.lines.push(...own)
      last.marks += rest.length
      last.y = row.y
    } else body.push({ lines: own, y: row.y, marks: rest.length })
    length += 1
  }
  const isMarked = body.some(({ marks: count }) => count > 0)
  const sentences = body
    .filter(({ marks: count }) => !isMarked || count > 0)
    .flatMap(({ lines }) => (isMarked ? [joined(lines)] : sentencesOf(lines, start)))
    .filter(Boolean)
  if (
    sentences.length < 2 ||
    (!isMarked && sentences.some((text) => takeMark(text).mark && text.endsWith(':')))
  )
    return undefined

  const title = head.flatMap(({ cells }) => cells.filter(({ x }) => x <= left + 40)).map(({ text }) => text)
  const names = columns.map((column) =>
    head
      .flatMap(({ cells }) => cells.filter((each) => each.x > left + 40 && isClosest(each, column, columns)))
      .map(({ text }) => text)
      .join(' '),
  )
  return {
    rows: [
      [[{ text: title.join(' ') }], ...names.map((text) => [{ text }])],
      ...sentences.map((text) => [[{ text }], ...names.map(() => [])]),
    ],
    length,
  }
}

const joined = (lines: Segment[]) => lines.map(({ text }) => text).join(' ')

/** Without marks, nothing says which lines are of the same sentence. One that had room for the next word has finished. */
function sentencesOf(lines: Segment[], end: number): string[] {
  const sentences: Segment[][] = []
  for (const line of lines) {
    const before = sentences.at(-1)?.at(-1)
    const [word = ''] = line.text.split(' ')
    const letter = before ? (before.right - before.x) / before.text.length : 0
    const hadRoom = before && before.right + (word.length + 1) * letter < end - 8
    if (before && !(hadRoom && /^[\p{Lu}\d]/u.test(line.text))) sentences.at(-1)!.push(line)
    else sentences.push([line])
  }
  return sentences.map(joined)
}

/** Several things apart, that are not something to mark. Above or below them there can be the rest of some of them. */
const isOfHead = ({ cells, isStrong }: Row, head: Row[]) => {
  const isNamed = cells.every(
    ({ text }) => text !== '' && !new RegExp(`[${square}${circle}]|${room}`).test(text),
  )
  if (!isNamed || cells.some(({ text }) => /[?:]$/.test(text) && text.length > 40)) return false
  const isAnswers = cells.length > 2
  const before = head[0]
  if (before && (isStrong !== before.isStrong || takeMark(cells[0]!.text).mark)) return false
  return isAnswers || (!!before && cells.every((each) => before.cells.some((other) => isUnder(each, other))))
}

const isUnder = (one: Segment, other: Segment) =>
  Math.abs(middleOf(one) - middleOf(other)) < Math.max(14, (other.right - other.x) / 2 + 4)
const isClosest = (one: Segment, column: Segment, columns: Segment[]) =>
  columns.toSorted(
    (a, b) => Math.abs(middleOf(a) - middleOf(one)) - Math.abs(middleOf(b) - middleOf(one)),
  )[0] === column
