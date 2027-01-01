import { mostSheetRows, type SheetToDeliver, type SheetToFillIn } from '@kaduforms/api'
import { type SheetCell, simplified } from '@kaduforms/core'
import { kindOf } from '../document/read-document.ts'
import type { SheetRow } from './workbook.ts'

/** In megabytes, of a million each. */
export const largestSheet = 10
/** What is written inside: with more, the browser would stop for too long. */
const largestText = 200_000_000
/** The titles are in one of the first ones: somebody can have written something over them. */
const mostBeforeTitles = 20

export type SheetProblem =
  | 'too-heavy'
  /** Not a spreadsheet, or one of another kind. */
  | 'other-kind'
  /** Of Excel before 2007. */
  | 'old-excel'
  | 'password'
  | 'broken'
  /** No sheet has the column that says which one each row is, or whose it is. */
  | 'no-number'
  | 'no-email'
  | 'no-columns'
  /** The same title twice. */
  | 'repeated'
  /** There is nothing written in those columns. */
  | 'blank'
  | 'too-long'

/** What there is in the spreadsheet, and where. */
interface Read {
  /** The number that each row has in the spreadsheet. */
  lines: number[]
}
export interface ReadSheet extends Read, Pick<SheetToFillIn, 'columns' | 'rows'> {
  /** How many have something written, and no number. */
  withoutNumber: number
}
export type ReadDeliveries = Read & Pick<SheetToDeliver, 'columns' | 'rows'>

interface Offered {
  id: string
  heading: string
}
interface NotRead {
  problem: SheetProblem
  title?: string
}
export type Reading<Sheet> = { read: Sheet } | NotRead

/** What somebody has written in a spreadsheet for the submissions. It is read here, and only the columns that count are sent. */
export const readSheet = (file: File, offered: Offered[]): Promise<Reading<ReadSheet>> =>
  open(file, (sheets) => understandSheets(sheets, offered))

/** The same, of what is written for each person. */
export const readDeliveries = (file: File, offered: Offered[]): Promise<Reading<ReadDeliveries>> =>
  open(file, (sheets) => understandDeliveries(sheets, offered))

type Sheets = (() => Iterable<SheetRow>)[]

async function open<Sheet>(
  file: File,
  understand: (sheets: Sheets) => Reading<Sheet>,
): Promise<Reading<Sheet>> {
  if (file.size > largestSheet * 1_000_000) return { problem: 'too-heavy' }
  const content = new Uint8Array(await file.arrayBuffer())
  const kind = kindOf(content)
  if (kind === 'old-word') return { problem: 'old-excel' }
  if (kind === 'password') return { problem: 'password' }
  if (kind !== 'word') return { problem: 'other-kind' }
  try {
    const [{ unzipSync }, { readWorkbook }] = await Promise.all([import('fflate'), import('./workbook.ts')])
    let total = 0
    const files = unzipSync(content, {
      filter({ name, originalSize }) {
        const isWanted = /\.(?:xml|rels)$/.test(name)
        if (isWanted) total += originalSize
        return isWanted && total <= largestText
      },
    })
    if (total > largestText) return { problem: 'too-heavy' }
    const sheets = readWorkbook(files)
    return sheets ? understand(sheets) : { problem: 'other-kind' }
  } catch {
    return { problem: 'broken' }
  }
}

const numberTitle = 'numero'
const emailTitle = 'correo'
const titleOf = (text: SheetCell) => simplified(`${text}`).replaceAll(/\s+/g, ' ').trim()

interface Place {
  place: number
  id: string
}
interface Filled {
  titles: Titles
  /** All the rows, also the one of the titles. */
  rows: Iterable<SheetRow>
  columns: Place[]
}

/** The first sheet with that title and something to fill in: the others can be of the tables, or of somebody. */
function findSheet(sheets: Sheets, offered: Offered[], title: string): Filled | NotRead {
  let isThere = false
  for (const rows of sheets) {
    const titles = titlesIn(rows(), title)
    if (!titles) continue
    isThere = true
    const wanted = new Map(offered.map(({ id, heading }) => [titleOf(heading), id]))
    const columns = [...titles.cells]
      .map(([place, text]) => ({ place, title: `${text}`.trim(), id: wanted.get(titleOf(text)) }))
      .filter((column) => column.id !== undefined)
    if (columns.length === 0) continue
    const twice = columns.find(({ id }, index) => columns.slice(0, index).some((other) => other.id === id))
    if (twice) return { problem: 'repeated', title: twice.title }
    return { titles, rows: rows(), columns: columns as Place[] }
  }
  return { problem: isThere ? 'no-columns' : title === emailTitle ? 'no-email' : 'no-number' }
}

interface Titles extends SheetRow {
  /** The column that says which one each row is, or whose it is. */
  key: number
}

const placeOf = ({ cells }: SheetRow, title: string) =>
  [...cells].find(([, text]) => titleOf(text) === title)?.[0]

function titlesIn(rows: Iterable<SheetRow>, title: string): Titles | undefined {
  let left = mostBeforeTitles
  for (const row of rows) {
    const key = placeOf(row, title)
    if (key !== undefined) return { ...row, key }
    left -= 1
    if (left === 0) return undefined
  }
  return undefined
}

/** What each row says, and in which line it is. */
function* under({ titles, rows, columns }: Filled) {
  for (const { line, cells } of rows) {
    if (line <= titles.line) continue
    const written = columns.map(({ place }) => blankless(cells.get(place)))
    const textIn = (place: number | undefined, most: number) =>
      `${(place === undefined ? undefined : cells.get(place)) ?? ''}`.trim().slice(0, most)
    yield { line, written, isBlank: written.every((cell) => cell === null), textIn }
  }
}

export function understandSheets(sheets: Sheets, offered: Offered[]): Reading<ReadSheet> {
  const found = findSheet(sheets, offered, numberTitle)
  if ('problem' in found) return found
  const rows: ReadSheet['rows'] = []
  const lines: number[] = []
  let withoutNumber = 0
  for (const { line, written, isBlank, textIn } of under(found)) {
    // The ones that say nothing are not sent.
    if (isBlank) continue
    const number = textIn(found.titles.key, 100)
    if (!number) withoutNumber += 1
    else if (rows.length === mostSheetRows) return { problem: 'too-long' }
    else {
      rows.push({ number, cells: written })
      lines.push(line)
    }
  }
  if (rows.length === 0) return { problem: 'blank' }
  return { read: { columns: found.columns.map(({ id }) => id), rows, lines, withoutNumber } }
}

/** A row for each person. One that says something, and not whose it is, is also sent: then it is said that it is wrong. */
export function understandDeliveries(sheets: Sheets, offered: Offered[]): Reading<ReadDeliveries> {
  const found = findSheet(sheets, offered, emailTitle)
  if ('problem' in found) return found
  const numbers = placeOf(found.titles, numberTitle)
  const rows: ReadDeliveries['rows'] = []
  const lines: number[] = []
  for (const { line, written, isBlank, textIn } of under(found)) {
    const email = textIn(found.titles.key, 320)
    const number = textIn(numbers, 100)
    if (isBlank && !email && !number) continue
    if (rows.length === mostSheetRows) return { problem: 'too-long' }
    rows.push({ email, ...(number && { number }), cells: written })
    lines.push(line)
  }
  if (rows.length === 0) return { problem: 'blank' }
  return { read: { columns: found.columns.map(({ id }) => id), rows, lines } }
}

const blankless = (cell: SheetCell | undefined): SheetCell | null =>
  cell === undefined || (typeof cell === 'string' && cell.trim() === '') ? null : cell
