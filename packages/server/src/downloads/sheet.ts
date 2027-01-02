import {
  type Answer,
  calculationOf,
  type Column,
  columnsOf,
  dayIn,
  type Form,
  languageName,
  onDay,
  proposalOf,
  questionsOf,
  scoredIn,
  seenWith,
  simplified,
  stateName,
} from '@kaduforms/core'
import {
  addressOf,
  columnsIn,
  isPending,
  type Received,
  type Table,
  type TableColumn,
  valueIn,
  senderNameOf,
  worthOf,
} from '../received.ts'

/** What goes in a cell: a text, a number, a day such as `2027-03-15`, a time such as `09:30`, or a moment. Nothing, if it is blank. */
export type Value = string | number | { day: string } | { time: string } | Date | undefined

export interface SheetColumn {
  heading: string
  valueOf: (submission: Received) => Value
}

/** The ones of the table, with one row for each submission. In a questionnaire, also what each answer is worth. */
export function sheetOf(table: Table, timeZone: string): SheetColumn[] {
  const { hasStarts, hasChanges, hasPeople, hasLanguages, isDelivered } = table
  return [
    { heading: 'Número', valueOf: ({ number }) => number },
    // To add others, the sheet has to say whose they are also when there is still none.
    ...when(isDelivered, { heading: 'Correo', valueOf: addressOf }),
    { heading: isDelivered ? 'Entregada' : 'Fecha', valueOf: ({ submittedAt }) => submittedAt },
    ...when(hasStarts, { heading: 'Empezada', valueOf: ({ startedAt }) => startedAt ?? undefined }),
    ...when(hasChanges, { heading: 'Cambiada', valueOf: ({ changedAt }) => changedAt ?? undefined }),
    ...when(
      hasPeople && !isDelivered,
      { heading: 'Enviado por', valueOf: senderNameOf },
      // In a request, it can also be from where it was sent.
      {
        heading: table.submissions.some(({ sender }) => sender) ? 'Correo' : 'Correo de la cuenta',
        valueOf: addressOf,
      },
    ),
    ...when(hasLanguages, {
      heading: 'Idioma',
      valueOf: ({ language }) => language && languageName(language),
    }),
    ...when(
      table.submissions.some(({ follows }) => follows),
      // The number of what the same person had sent before, to find it in the sheet of the other form.
      { heading: 'Viene de', valueOf: ({ follows }) => follows ?? undefined },
    ),
    ...scoreColumns(table),
    ...stateColumns(table),
    ...questionColumns(table, proposalsIn(table, timeZone)),
  ]
}

const when = (isThere: boolean, ...columns: SheetColumn[]) => (isThere ? columns : [])

/** Somebody has answered it as a questionnaire. */
const hasScores = ({ submissions }: Table) => submissions.some(({ score }) => score)

function scoreColumns(table: Table): SheetColumn[] {
  const { isByPerson, isReleasing, submissions } = table
  if (!hasScores(table)) return []
  return [
    // One with something still to be corrected would be added to the others as if it were finished.
    { heading: 'Nota', valueOf: ({ score }) => (score?.pending ? undefined : score?.points) },
    { heading: 'Nota máxima', valueOf: ({ score }) => score && worthOf(score) },
    ...when(isByPerson || isReleasing, { heading: 'Estado', valueOf: stateOf }),
    ...when(
      submissions.some(({ comment }) => comment),
      { heading: 'Comentario', valueOf: ({ comment }) => comment ?? undefined },
    ),
  ]
}

function stateOf(submission: Received): string | undefined {
  if (!submission.score) return undefined
  if (isPending(submission)) return 'Por corregir'
  if (!submission.release) return 'Corregida'
  return submission.release === 'released' ? 'Publicada' : 'Sin publicar'
}

/** The last time that somebody has put it in another state. */
const lastOf = ({ stateChanges }: Received) => stateChanges.at(-1)

/** Of a request, in which state it is, since when, and the last thing that has been said of it. */
function stateColumns({ states, submissions }: Table): SheetColumn[] {
  if (states.length === 0) return []
  return [
    {
      heading: 'Estado',
      valueOf: ({ state }) => state && stateName(state),
    },
    {
      heading: 'Desde',
      valueOf: (submission) => new Date(lastOf(submission)?.at ?? submission.submittedAt),
    },
    ...when(
      submissions.some((each) => lastOf(each)?.message),
      { heading: 'Comentario', valueOf: (submission) => lastOf(submission)?.message },
    ),
  ]
}

/**
 * The title of each column of the questions, in a form that nobody answers. None is like another one, nor like the ones that are
 * not of a question: what is written in the sheet is found again by it. The versions go from the last one to the first one.
 */
export function deliveryHeadingsIn(versions: Form[]): Map<string, string> {
  const usual = [
    'Número',
    'Correo',
    'Entregada',
    'Empezada',
    'Cambiada',
    'Idioma',
    'Viene de',
    ...(versions.some(({ quiz }) => quiz) ? ['Nota', 'Nota máxima', 'Estado', 'Comentario'] : []),
    ...(versions.some(({ request }) => request) ? ['Estado', 'Desde', 'Comentario'] : []),
  ]
  const columns = columnsIn(versions).filter(({ isOfTeam }) => !isOfTeam)
  return apart(columns, usual, (heading, copy) => `${heading} (${copy + 1})`)
}

/** What each one is called in the sheet, when its title is already of another one. */
function apart(
  columns: TableColumn[],
  before: string[],
  another: (heading: string, copy: number) => string,
): Map<string, string> {
  const taken = new Set(before.map(simplified))
  return new Map(
    columns.map((column) => {
      const usual = headingOfColumn(column)
      let heading = usual
      for (let copy = 1; taken.has(simplified(heading)); copy += 1) heading = another(usual, copy)
      taken.add(simplified(heading))
      return [column.id, heading]
    }),
  )
}

/** The ones that do not depend on the form. */
const usualHeadings = [
  'Número',
  'Fecha',
  'Empezada',
  'Cambiada',
  'Enviado por',
  'Correo de la cuenta',
  'Idioma',
  'Viene de',
  'Nota',
  'Nota máxima',
  'Estado',
  'Desde',
  'Comentario',
]

/** The title of each column of the unit. None is like another one: what is written in the sheet is found again by it. */
export const teamHeadingsIn = (columns: TableColumn[]): Map<string, string> =>
  apart(
    columns.filter(({ isOfTeam }) => isOfTeam),
    [...usualHeadings, ...columns.filter(({ isOfTeam }) => !isOfTeam).map(headingOfColumn)],
    (heading, copy) => `${heading} (unidad${copy > 1 ? ` ${copy}` : ''})`,
  )

/** What was calculated, where who answers could put another thing. */
type Proposals = (question: string) => ((submission: Received) => Answer | undefined) | undefined

function proposalsIn({ versions }: Table, timeZone: string): Proposals {
  const proposed = new Set(
    [...versions.values()]
      .flatMap(({ pages }) => questionsOf(pages))
      .filter((question) => calculationOf(question)?.canChange)
      .map(({ id }) => id),
  )
  const known = new WeakMap<Received, Map<string, Answer | undefined>>()
  const proposalsOf = (submission: Received) => {
    const { version, submittedAt, answers } = submission
    const form = onDay(versions.get(version)!, dayIn(timeZone, submittedAt))
    const all = questionsOf(seenWith(form, answers).pages)
    return new Map(all.map((question) => [question.id, proposalOf(question)]))
  }
  return (question) =>
    proposed.has(question)
      ? (submission) => {
          const found = known.get(submission) ?? proposalsOf(submission)
          known.set(submission, found)
          return found.get(question)
        }
      : undefined
}

/** After the ones of each question, what was calculated, its points and what has been said of it. */
function questionColumns(table: Table, proposals: Proposals): SheetColumn[] {
  const { versions, columns, submissions, isDelivered } = table
  const headings = new Map([
    ...teamHeadingsIn(columns),
    ...(isDelivered ? deliveryHeadingsIn([...versions.values()]) : []),
  ])
  const answerColumns = (column: TableColumn, index: number): SheetColumn[] => {
    const proposal = column.isOfTeam ? undefined : proposals(column.id)
    const answer = answerColumn(column, index, headings.get(column.id))
    if (!proposal) return [answer]
    return [
      answer,
      {
        heading: `Calculado: ${answer.heading}`,
        valueOf: (submission) => toValue(column.kind, proposal(submission)),
      },
    ]
  }
  if (!hasScores(table)) return columns.flatMap(answerColumns)
  const forms = [...versions.values()]
  const owners = new Map(
    forms
      .flatMap(({ pages }) => questionsOf(pages))
      .flatMap((question) => columnsOf(question).map(({ id }) => [id, question.id] as const)),
  )
  // The last version at the end, so that its names are the ones that stay.
  const scored = new Map(
    forms
      .toReversed()
      .flatMap(scoredIn)
      .map(({ id, label }) => [id, label]),
  )
  return columns.flatMap((column, index) => {
    const question = owners.get(column.id)!
    const label = scored.get(question)
    const answer = answerColumns(column, index)
    if (label === undefined || owners.get(columns[index + 1]?.id ?? '') === question) return answer
    // A row of a scale that is no longer there is at the end, on its own.
    scored.delete(question)
    return [
      ...answer,
      {
        heading: `Puntos: ${label}`,
        valueOf: ({ score }) => score?.questions?.find(({ id }) => id === question)?.points,
      },
      ...when(
        submissions.some(({ marks }) => marks[question]?.comment),
        { heading: `Comentario: ${label}`, valueOf: ({ marks }) => marks[question]?.comment },
      ),
    ]
  })
}

/** What a number is of goes here: only the number is in the cell, to add it to others. */
export const headingOf = (label: string, unit: string | undefined): string =>
  unit ? `${label} (${unit})` : label

export const headingOfColumn = ({ label, kind, unit }: TableColumn) =>
  headingOf(label, kind === 'number' ? unit : undefined)

const answerColumn = (column: TableColumn, index: number, heading = headingOfColumn(column)): SheetColumn => {
  const { kind } = column
  return {
    heading,
    valueOf(submission) {
      const text = submission.texts[index]!
      if (text === '') return undefined
      return kind === 'number' || kind === 'day' || kind === 'time'
        ? toValue(kind, valueIn(submission, column))
        : text
    },
  }
}

export function toValue(kind: Column['kind'], answer: unknown): Value {
  if (answer === undefined) return undefined
  if (kind === 'day') return { day: answer as string }
  return kind === 'time' ? { time: answer as string } : (answer as number | string)
}
