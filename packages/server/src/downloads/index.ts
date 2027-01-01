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
  /** The one of the university, that says on which day each one was sent. */
  timeZone: string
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

/** Nothing if the time zone does not exist. */
export function timeIn(timeZone = 'UTC'): Download['localTime'] | undefined {
  // In Sweden dates are written as programs do.
  try {
    const format = new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short', timeStyle: 'medium' })
    return (date) => format.format(date)
  } catch {
    return undefined
  }
}
