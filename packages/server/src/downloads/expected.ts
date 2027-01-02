import { type Expected, type ExpectedAnswers, type ExpectedOption, stateOfExpected } from '@kaduforms/api'
import type { Download } from './index.ts'
import type { Value } from './sheet.ts'
import { type Sheet, sheetNames, writeSheets } from './spreadsheet.ts'

const states = { arrived: 'Ha llegado', missing: 'Falta', 'not-needed': 'No hace falta' }

/** What is awaited, with a sheet for each question that says it and a row for each option. */
export function writeExpected(
  { questions }: Pick<Expected, 'questions'>,
  localTime: Download['localTime'],
): Uint8Array {
  const names = sheetNames(
    questions.map(({ label }) => label),
    [],
  )
  return writeSheets(
    questions.map((question, index) => sheetOf(names[index]!, question)),
    localTime,
  )
}

/** A column, if there is something to put in it. */
const when = (isThere: boolean, heading: string, valueOf: (option: ExpectedOption) => Value) =>
  isThere ? [{ heading, valueOf }] : []

function sheetOf(name: string, { label, groupedBy, options }: ExpectedAnswers): Sheet {
  const columns = [
    ...when(groupedBy !== undefined, groupedBy ?? '', ({ group }) => group),
    ...when(true, label, (option) => option.label),
    ...when(
      true,
      'Responsable',
      ({ inCharge }) => inCharge.map(({ email }) => email).join(', ') || undefined,
    ),
    ...when(true, 'Estado', (option) => states[stateOfExpected(option)]),
    ...when(true, 'Respuestas', ({ total }) => total),
    ...when(true, 'Última', ({ latest: [last] }) => last && new Date(last.submittedAt)),
    ...when(true, 'Número', ({ latest: [last] }) => last?.number),
    ...when(
      options.some(({ latest }) => latest.some(({ person }) => person)),
      'Enviada por',
      ({ latest: [last] }) => last?.person,
    ),
    ...when(
      options.some(({ notNeeded }) => notNeeded),
      'Por qué no hace falta',
      ({ notNeeded }) => notNeeded?.reason,
    ),
  ]
  return {
    name,
    headings: columns.map(({ heading }) => heading),
    rows: options.map((option) => columns.map(({ valueOf }) => valueOf(option))),
  }
}
