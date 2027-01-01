import { questionsOf, type SentFile, stateName, translated, wordsOf } from '@kaduforms/core'
import type { Database } from '../database.ts'
import { crcsOf } from '../files.ts'
import type { readOwn } from '../own-submissions.ts'
import { columnsIn, textsOf, worthOf } from '../received.ts'
import { entriesOf, inName } from './attached.ts'
import type { Download } from './index.ts'
import { rowsSheetsOf } from './rows.ts'
import { headingOfColumn, toValue, type Value } from './sheet.ts'
import { type Sheet, sheetNames, writeSheets } from './spreadsheet.ts'
import type { Entry } from './zip.ts'

// What somebody has sent with its name, to keep it or to add it up. It has what its person reads in the page of each one.

export type Own = Awaited<ReturnType<typeof readOwn>>[number]

/** A column, and what it has of each submission. */
interface OwnColumn {
  heading: string
  valueOf: (submission: Own) => Value
}

/** The list of all of them, and then a sheet for each form and for each table that it has. */
export function writeOwnSheets(
  submissions: Own[],
  language: string,
  localTime: Download['localTime'],
): Uint8Array {
  const words = wordsOf(language).sent
  const read = submissions.map((each) => ({ ...each, form: translated(each.form, language) }))
  const ofForms = [...Map.groupBy(read, ({ formId }) => formId).values()].flatMap((own) =>
    sheetsOfForm(own, language),
  )
  const list = sheetOf(words.title, read, [
    { heading: words.form, valueOf: ({ form }) => form.title },
    ...usualColumns(read, language),
  ])
  const names = sheetNames(
    ofForms.map(({ name }) => name),
    [words.title],
  )
  return writeSheets([list, ...ofForms.map((sheet, index) => ({ ...sheet, name: names[index]! }))], localTime)
}

const sheetOf = (name: string, submissions: Own[], columns: OwnColumn[]): Sheet => ({
  name,
  headings: columns.map(({ heading }) => heading),
  rows: submissions.map((submission) => columns.map(({ valueOf }) => valueOf(submission))),
})

function usualColumns(submissions: Own[], language: string): OwnColumn[] {
  const words = wordsOf(language).sent
  const when = (is: (submission: Own) => unknown, ...columns: OwnColumn[]) =>
    submissions.some(is) ? columns : []
  return [
    { heading: words.number, valueOf: ({ number }) => number },
    { heading: words.at, valueOf: ({ submittedAt }) => submittedAt },
    ...when(({ changedAt }) => changedAt, {
      heading: words.changedAt,
      valueOf: ({ changedAt }) => changedAt ?? undefined,
    }),
    ...when(({ state }) => state, {
      heading: words.state,
      valueOf: ({ state }) => state && stateName(state, language),
    }),
    ...when(
      ({ score }) => score,
      // One with something still to be corrected is not its score yet.
      { heading: words.score, valueOf: ({ score }) => (score?.pending ? undefined : score?.points) },
      { heading: words.most, valueOf: ({ score }) => score && worthOf(score) },
    ),
  ]
}

/** The last version at the beginning: its names are the ones that stay. */
function sheetsOfForm(own: Own[], language: string): Sheet[] {
  const versions = new Map(
    own.toSorted((one, other) => other.version - one.version).map(({ version, form }) => [version, form]),
  )
  const { title } = [...versions.values()][0]!
  const cells = new Map(
    own.map(({ number, form, answers }) => [
      number,
      textsOf(
        questionsOf(form.pages).map((question) => ({ question, answer: answers[question.id] })),
        language,
      ),
    ]),
  )
  const answered: OwnColumn[] = columnsIn([...versions.values()]).map((column) => ({
    heading: headingOfColumn(column),
    valueOf({ number, answers }) {
      const text = cells.get(number)!.get(column.id)
      if (!text) return undefined
      const { kind } = column
      return kind === 'number' || kind === 'day' || kind === 'time' ? toValue(kind, answers[column.id]) : text
    },
  }))
  const told = new Set(own.flatMap(({ told: lines }) => lines?.map(({ label }) => label) ?? []))
  return [
    sheetOf(title, own, [
      ...usualColumns(own, language),
      ...answered,
      ...[...told].map((heading) => ({
        heading,
        valueOf: ({ told: found }: Own) => found?.find(({ label }) => label === heading)?.lines.join(', '),
      })),
    ]),
    ...rowsSheetsOf({ versions }, language).map(({ label, headings, rowsOf }) => ({
      name: label,
      headings,
      rows: rowsOf(own.map((each) => ({ ...each, team: [] }))),
    })),
  ]
}

/** The ones of each submission in a folder with its number and the name of its form. */
export async function listOwnFiles(
  database: Database,
  personId: string,
  submissions: Own[],
  language: string,
  localTime: Download['localTime'],
): Promise<Entry[]> {
  const sent = submissions.map(({ number, submittedAt, changedAt, form: original, answers }) => {
    const form = translated(original, language)
    return {
      folder: `${number} ${inName(form.title, 60)}`,
      date: localTime(changedAt ?? submittedAt),
      files: questionsOf(form.pages).flatMap(({ id, type, label }) =>
        type === 'file' ? ((answers[id] ?? []) as SentFile[]).map((file) => ({ label, file })) : [],
      ),
    }
  })
  return entriesOf(database, await crcsOf(database, { personId }), sent)
}
