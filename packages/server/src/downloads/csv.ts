import { type Download, headings } from './index.ts'

/** Separated by commas, with the numbers and the dates as programs write them: https://www.rfc-editor.org/rfc/rfc4180 */
export function writeCsv({ table: { columns }, submissions, localTime }: Download): string {
  const rows = [
    [...headings, ...columns.map(({ label }) => textCell(label))],
    ...submissions.map(({ number, submittedAt, answers, texts }) => [
      number,
      localTime(submittedAt),
      ...columns.map(({ id, kind }, index) =>
        kind === 'text' ? textCell(texts[index]!) : `${answers[id] ?? ''}`,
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
