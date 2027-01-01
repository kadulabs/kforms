import { mostSheetRows, type SheetToFillIn, type TeamSheet } from '@kaduforms/api'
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
  /** No sheet has the column with the numbers. */
  | 'no-number'
  | 'no-columns'
  /** The same title twice. */
  | 'repeated'
  /** There is nothing written in those columns. */
  | 'blank'
  | 'too-long'

export interface ReadSheet extends Pick<SheetToFillIn, 'columns' | 'rows'> {
  /** The number that each row has in the spreadsheet. */
  lines: number[]
  /** How many have something written, and no number. */
  withoutNumber: number
}

type Column = TeamSheet['columns'][number]
export type Reading = { read: ReadSheet } | { problem: SheetProblem; title?: string }

/** What somebody has written in a spreadsheet for the submissions. It is read here, and only the columns that count are sent. */
export async function readSheet(file: File, offered: Column[]): Promise<Reading> {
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
    return sheets ? understandSheets(sheets, offered) : { problem: 'other-kind' }
  } catch {
    return { problem: 'broken' }
  }
}

const numberTitle = 'numero'
const titleOf = (text: SheetCell) => simplified(`${text}`).replaceAll(/\s+/g, ' ').trim()

/** The first sheet with the numbers and something to fill in: the others can be of the tables, or of somebody. */
export function understandSheets(sheets: (() => Iterable<SheetRow>)[], offered: Column[]): Reading {
  let hasNumber = false
  for (const rows of sheets) {
    const titles = titlesIn(rows())
    if (!titles) continue
    hasNumber = true
    const wanted = new Map(offered.map(({ id, heading }) => [titleOf(heading), id]))
    const columns = [...titles.cells]
      .map(([place, text]) => ({ place, title: `${text}`.trim(), id: wanted.get(titleOf(text)) }))
      .filter((column) => column.id !== undefined)
    if (columns.length === 0) continue
    const twice = columns.find(({ id }, index) => columns.slice(0, index).some((other) => other.id === id))
    if (twice) return { problem: 'repeated', title: twice.title }
    return rowsUnder(titles, rows(), columns as { place: number; id: string }[])
  }
  return { problem: hasNumber ? 'no-columns' : 'no-number' }
}

interface Titles extends SheetRow {
  /** The column with the numbers. */
  numbers: number
}

function titlesIn(rows: Iterable<SheetRow>): Titles | undefined {
  let left = mostBeforeTitles
  for (const row of rows) {
    const [numbers] = [...row.cells].find(([, text]) => titleOf(text) === numberTitle) ?? []
    if (numbers !== undefined) return { ...row, numbers }
    left -= 1
    if (left === 0) return undefined
  }
  return undefined
}

function rowsUnder(
  titles: Titles,
  all: Iterable<SheetRow>,
  columns: { place: number; id: string }[],
): Reading {
  const rows: ReadSheet['rows'] = []
  const lines: number[] = []
  let withoutNumber = 0
  for (const { line, cells } of all) {
    if (line <= titles.line) continue
    const written = columns.map(({ place }) => blankless(cells.get(place)))
    // The ones that say nothing are not sent.
    if (written.every((cell) => cell === null)) continue
    const number = `${cells.get(titles.numbers) ?? ''}`.trim()
    if (!number) withoutNumber += 1
    else if (rows.length === mostSheetRows) return { problem: 'too-long' }
    else {
      rows.push({ number: number.slice(0, 100), cells: written })
      lines.push(line)
    }
  }
  if (rows.length === 0) return { problem: 'blank' }
  return { read: { columns: columns.map(({ id }) => id), rows, lines, withoutNumber } }
}

const blankless = (cell: SheetCell | undefined): SheetCell | null =>
  cell === undefined || (typeof cell === 'string' && cell.trim() === '') ? null : cell
