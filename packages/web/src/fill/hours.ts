import { formatWeekday, mostSlots, weekdays } from '@kaduforms/core'
import type { Words } from '../words/words.ts'
import type { Schedule, Table } from './written.ts'

/** Near the end, it is said how many fit. */
const almostAll = mostSlots - 5

/** The hours of each week, as if they were a table. All of it is needed: to say it in each column would be too much. */
export function hoursOf(
  { id, days = [...weekdays] }: Schedule,
  { fill: { schedule: text }, language }: Pick<Words, 'fill' | 'language'>,
  total = 0,
): Table {
  return {
    id,
    type: 'table',
    label: '',
    rowName: text.slot,
    ...(total >= almostAll && { maxRows: mostSlots }),
    columns: [
      {
        id: 'day',
        type: 'choice',
        label: text.day,
        options: weekdays
          .filter((day) => days.includes(day))
          .map((day) => ({ id: `${day}`, label: capital(formatWeekday(day, language)) })),
      },
      { id: 'start', type: 'time', label: text.start },
      { id: 'end', type: 'time', label: text.end },
    ],
  }
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
