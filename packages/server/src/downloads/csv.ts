import type { Download } from './index.ts'
import { sheetOf, type Value } from './sheet.ts'

/** Separated by commas, with the numbers and the dates as programs write them: https://www.rfc-editor.org/rfc/rfc4180 */
export function writeCsv({ table, submissions, localTime, timeZone }: Download): string {
  const columns = sheetOf(table, timeZone)
  const cell = (value: Value): string => {
    if (value === undefined) return ''
    if (typeof value === 'string') return textCell(value)
    if (typeof value === 'number') return `${value}`
    if (value instanceof Date) return localTime(value)
    return 'day' in value ? value.day : value.time
  }
  const rows = [
    columns.map(({ heading }) => textCell(heading)),
    ...submissions.map((submission) => columns.map(({ valueOf }) => cell(valueOf(submission)))),
  ]
  // The mark at the beginning says to the spreadsheets that the accents are in UTF-8.
  return `\uFEFF${rows.map((row) => `${row.join(',')}\r\n`).join('')}`
}

function textCell(text: string): string {
  // A spreadsheet runs what begins like this, and anybody can have written it: https://owasp.org/www-community/attacks/CSV_Injection
  const start = /^[=+\-@\t]/.test(text) ? `'${text}` : text
  // Where the decimals have a comma, a spreadsheet also begins a cell after a semicolon or in another line. A dash and a space are a list.
  const safe = start.replaceAll(/([;\r\n][ \t]*)(?=[=+@]|-(?! ))/g, "$1'")
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
