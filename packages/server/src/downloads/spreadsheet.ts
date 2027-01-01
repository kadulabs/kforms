import { strToU8, zipSync } from 'fflate'
import type { Download } from './index.ts'
import { rowsSheetsOf } from './rows.ts'
import { sheetOf, type Value } from './sheet.ts'

// The least that a spreadsheet needs: https://ecma-international.org/publications-and-standards/standards/ecma-376/

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const relationships = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const packages = 'http://schemas.openxmlformats.org/package/2006'
const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml'

/** The position of each one in `cellXfs`. The dates are written as in the country of who opens it. */
const styles = { heading: 1, day: 2, moment: 3, time: 4 }

export interface Sheet {
  name: string
  headings: string[]
  rows: Value[][]
}

export function writeSpreadsheet({ table, submissions, localTime, timeZone }: Download): Uint8Array {
  const columns = sheetOf(table, timeZone)
  const tables = rowsSheetsOf(table)
  const names = sheetNames(
    tables.map(({ label }) => label),
    [answersName],
  )
  const sheets = [
    {
      name: answersName,
      headings: columns.map(({ heading }) => heading),
      rows: submissions.map((submission) => columns.map(({ valueOf }) => valueOf(submission))),
    },
    ...tables.map(({ headings, rowsOf }, index) => ({
      name: names[index]!,
      headings,
      rows: rowsOf(submissions),
    })),
  ]
  return writeSheets(sheets, localTime)
}

/** The name of each one can only be in one of them. */
export function writeSheets(sheets: Sheet[], localTime: Download['localTime']): Uint8Array {
  const files = {
    ...structureOf(sheets.map(({ name }) => name)),
    ...Object.fromEntries(
      sheets.map((sheet, index) => [`xl/worksheets/sheet${index + 1}.xml`, writeSheet(sheet, localTime)]),
    ),
  }
  const contents = Object.entries(files).map(([path, text]) => [path, strToU8(text)] as const)
  // With more compression it takes twice as long, and it is almost as big.
  return zipSync(Object.fromEntries(contents), { level: 1 })
}

/** All that is not a sheet. */
function structureOf(names: string[]): Record<string, string> {
  const each = (write: (number: number, name: string) => string) =>
    names.map((name, index) => write(index + 1, name)).join('')
  return {
    '[Content_Types].xml': `${xml}<Types xmlns="${packages}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${contentType}.sheet.main+xml"/>${each((number) => `<Override PartName="/xl/worksheets/sheet${number}.xml" ContentType="${contentType}.worksheet+xml"/>`)}<Override PartName="/xl/styles.xml" ContentType="${contentType}.styles+xml"/></Types>`,
    '_rels/.rels': `${xml}<Relationships xmlns="${packages}/relationships"><Relationship Id="rId1" Type="${relationships}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${xml}<workbook xmlns="${spreadsheet}" xmlns:r="${relationships}"><sheets>${each((number, name) => `<sheet name="${escape(name).replaceAll('"', '&quot;')}" sheetId="${number}" r:id="rId${number}"/>`)}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${xml}<Relationships xmlns="${packages}/relationships">${each((number) => `<Relationship Id="rId${number}" Type="${relationships}/worksheet" Target="worksheets/sheet${number}.xml"/>`)}<Relationship Id="rId${names.length + 1}" Type="${relationships}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${xml}<styleSheet xmlns="${spreadsheet}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" numFmtId="14" applyNumberFormat="1"/><xf xfId="0" numFmtId="22" applyNumberFormat="1"/><xf xfId="0" numFmtId="20" applyNumberFormat="1"/></cellXfs></styleSheet>`,
  }
}

const answersName = 'Respuestas'
/** More do not fit in the name of a sheet. */
const longestName = 31

/** The questions, without what a sheet cannot have in its name, and none of them twice. */
export function sheetNames(labels: string[], used: string[]): string[] {
  // Excel keeps the last two for itself.
  const taken = new Set([...used, 'History', 'Historial'].map(lower))
  return labels.map((label) => {
    const whole = label
      .replaceAll(/[¿?]/g, '')
      .replaceAll(/[[\]:*/\\\s]+/g, ' ')
      .replaceAll(/^[' ]+|[' ]+$/g, '')
    const cut = (length: number) => (whole || 'Tabla').slice(0, length).replace(/[' ]+$/, '')
    let name = cut(longestName)
    for (let number = 2; taken.has(lower(name)); number += 1) {
      const end = ` (${number})`
      name = cut(longestName - end.length) + end
    }
    taken.add(lower(name))
    return name
  })
}
const lower = (name: string) => name.toLowerCase()

function writeSheet({ headings, rows }: Sheet, localTime: Download['localTime']): string {
  const letters = headings.map((_, index) => lettersOf(index))
  const row = (index: number, cells: (Cell | undefined)[]) =>
    `<row r="${index}">${cells.map((cell, column) => cell?.(`${letters[column]}${index}`) ?? '').join('')}</row>`
  const cellOf = (value: Value): Cell | undefined => {
    if (value === undefined || value === '') return undefined
    if (typeof value === 'string') return textCell(value)
    if (typeof value === 'number') return numberCell(value)
    if (value instanceof Date) return numberCell(daysTo(localTime(value).replace(' ', 'T')), styles.moment)
    return 'day' in value
      ? numberCell(daysTo(`${value.day}T00:00:00`), styles.day)
      : numberCell(partOfDay(value.time), styles.time)
  }
  const written = [
    row(
      1,
      headings.map((heading) => textCell(heading, styles.heading)),
    ),
    ...rows.map((values, index) => row(index + 2, values.map(cellOf))),
  ]
  const last = `${letters.at(-1)}${written.length}`
  // The titles and the number stay in sight, and each column can be filtered.
  return `${xml}<worksheet xmlns="${spreadsheet}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${letters.length}" width="22" customWidth="1"/></cols><sheetData>${written.join('')}</sheetData><autoFilter ref="A1:${last}"/></worksheet>`
}

/** What is written in a place, such as `B2`. */
type Cell = (place: string) => string

const numberCell =
  (value: number, style = 0): Cell =>
  (place) =>
    `<c r="${place}" s="${style}"><v>${value}</v></c>`

const textCell =
  (text: string, style = 0): Cell =>
  (place) =>
    `<c r="${place}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escape(text)}</t></is></c>`

/** Nothing that somebody writes can leave its cell, nor make a file that does not open. */
function escape(text: string): string {
  return (
    text
      // The most that fits in a cell.
      .slice(0, 32_767)
      .toWellFormed()
      .replaceAll(/[\uFFFE\uFFFF]/g, '')
      // `_x0041_` is a way to write an A.
      .replaceAll(/_(?=x[\da-f]{4}_)/gi, '_x005F_')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  )
}

/** From 0 to `A`, and from 26 to `AA`. */
const lettersOf = (index: number): string =>
  (index < 26 ? '' : lettersOf(Math.floor(index / 26) - 1)) + String.fromCodePoint(65 + (index % 26))

/** Since the last day of 1899, which is how a spreadsheet counts. */
const daysTo = (moment: string) => Date.parse(`${moment}Z`) / 86_400_000 + 25_569

/** From `06:00` to 0.25. */
function partOfDay(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return (hours * 60 + minutes) / 1440
}
