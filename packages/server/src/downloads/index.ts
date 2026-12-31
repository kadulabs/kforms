import { languageName } from '@kforms/core'
import type { Received, Table } from '../received.ts'
import { writeCsv } from './csv.ts'
import { writeJson } from './json.ts'
import { writeSpreadsheet } from './spreadsheet.ts'

export interface Download {
  slug: string
  table: Table
  /** The ones that have been found, in their order. */
  submissions: Received[]
  /** `2026-12-31 10:48:05`, where the person that downloads it is. */
  localTime: (date: Date) => string
}

interface Format {
  type: string
  write: (download: Download) => string | Uint8Array
}

/** By the extension of the file. */
export const formats: Record<'xlsx' | 'csv' | 'json', Format> = {
  xlsx: {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    write: writeSpreadsheet,
  },
  csv: { type: 'text/csv; charset=utf-8', write: writeCsv },
  json: { type: 'application/json; charset=utf-8', write: writeJson },
}

/** The columns that are before the questions. */
export const headingsOf = ({ hasStarts, hasChanges, hasPeople, hasLanguages }: Table) => [
  'Número',
  'Fecha',
  ...(hasStarts ? ['Empezada'] : []),
  ...(hasChanges ? ['Cambiada'] : []),
  ...(hasPeople ? ['Enviado por', 'Correo de la cuenta'] : []),
  ...(hasLanguages ? ['Idioma'] : []),
]

/** What goes in the columns of when it was begun and changed, if they are there. */
export const momentsOf = ({ hasStarts, hasChanges }: Table, { startedAt, changedAt }: Received) => [
  ...(hasStarts ? [startedAt] : []),
  ...(hasChanges ? [changedAt] : []),
]

/** What goes in the others, if they are there. */
export const personOf = ({ hasPeople, hasLanguages }: Table, { person, language }: Received) => [
  ...(hasPeople ? [person?.name ?? '', person?.email ?? ''] : []),
  ...(hasLanguages ? [language ? languageName(language) : ''] : []),
]

/** It fails if the time zone does not exist. */
export function localTimeIn(timeZone: string): Download['localTime'] {
  // In Sweden dates are written as programs do.
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short', timeStyle: 'medium' })
  return (date) => format.format(date)
}
