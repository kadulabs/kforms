import type { ColumnType, TableColumn } from '@kaduforms/core'
import type { CSSProperties } from 'react'

/** What the field of each type needs to be written in, in rem, and what it takes of the room that is left. */
const widths: Record<ColumnType, [least: number, share: number]> = {
  text: [8.5, 3],
  number: [6, 1],
  date: [8.75, 1],
  time: [6, 1],
  choice: [9.25, 2],
  email: [11, 2],
  phone: [7.5, 1],
  web: [11, 2],
  identity: [7, 1],
  postcode: [5.5, 1],
  iban: [14, 2],
}
/** What fits, in rem, in each of the widths of `rows.css`, without what there is at the sides. */
const sizes = [
  { name: 'few', most: 34 },
  { name: 'some', most: 40 },
  { name: 'many', most: 52 },
]
const leastOf = (column: TableColumn) =>
  widths[column.type][0] + ('unit' in column && column.unit ? column.unit.length * 0.5 + 0.5 : 0)

/** From which width a table is seen as one, and not as cards, that `rows.css` decides. With more columns, never. */
export function layoutOf(columns: TableColumn[]): { className: string; style: CSSProperties } {
  const least = columns.reduce((total, column) => total + leastOf(column) + 0.5, 4.5)
  const line = columns.map((column) => `minmax(${leastOf(column)}rem, ${widths[column.type][1]}fr)`).join(' ')
  const size = sizes.find(({ most }) => least <= most)
  return {
    className: size ? `rows rows--${size.name}` : 'rows',
    style: { '--rows-line': line } as CSSProperties,
  }
}
