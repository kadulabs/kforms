import { type Download, headingsOf, momentsOf, personOf } from './index.ts'

/** Separated by commas, with the numbers and the dates as programs write them: https://www.rfc-editor.org/rfc/rfc4180 */
export function writeCsv({ table, submissions, localTime }: Download): string {
  const { columns } = table
  const rows = [
    [...headingsOf(table), ...columns.map(({ label }) => textCell(label))],
    ...submissions.map((submission) => [
      submission.number,
      localTime(submission.submittedAt),
      ...momentsOf(table, submission).map((date) => (date ? localTime(date) : '')),
      ...personOf(table, submission).map(textCell),
      ...columns.map(({ id, kind }, index) =>
        kind === 'number' || kind === 'day'
          ? `${submission.answers[id] ?? ''}`
          : textCell(submission.texts[index]!),
      ),
    ]),
  ]
  // The mark at the beginning says to the spreadsheets that the accents are in UTF-8.
  return `\uFEFF${rows.map((row) => `${row.join(',')}\r\n`).join('')}`
}

function textCell(text: string): string {
  // A spreadsheet runs what begins like this, and anybody can have written it: https://owasp.org/www-community/attacks/CSV_Injection
  const safe = /^[=+\-@\t]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
