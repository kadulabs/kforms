import { circle, type Line, room, square, type Table } from './line.ts'

/** Several sentences with the same answers. */
export interface Grid {
  /** What is above the sentences. */
  title?: string
  rows: string[]
  columns: string[]
}

const textOf = (cell: Line[] | undefined) =>
  (cell ?? [])
    .map(({ text }) => text.trim())
    .filter(Boolean)
    .join(' ')

/** Nothing, or something to mark. The numbers of a scale are also marks. */
const isToMark = (text: string) =>
  new RegExp(`^(?:[${square}${circle}\\s]|\\[\\s*\\]|\\(\\s*\\)|\\d{1,2}|${room})*$`).test(text)
const isOrdinal = (text: string) => /^(?:\d{1,2}|[a-z])[.)]?$/i.test(text)

const longestAnswer = 60

/** A table with an answer above each column and a sentence in each row. Nothing if it is another thing. */
export function gridOf({ rows }: Table): Grid | undefined {
  let cells = rows.map((row) => row.map(textOf)).filter((row) => row.some(Boolean))
  // Above the answers there can be a row with only the question.
  let title = ''
  while (cells.length > 2 && cells[0]!.filter(Boolean).length === 1) {
    title = [title, cells[0]!.find(Boolean)].filter(Boolean).join(' ')
    cells = cells.slice(1)
  }
  const width = Math.max(0, ...cells.map((row) => row.length))
  // The sentences can have a number in a column of their own.
  const body = cells.slice(1)
  if (width > 3 && body.length > 0 && body.every((row) => isOrdinal(row[0] ?? '') && !isToMark(row[1] ?? '')))
    cells = cells.map(([first = '', second = '', ...others]) => [
      isOrdinal(first) ? second : first || second,
      ...others,
    ])
  const [head = [], ...lines] = cells
  const columns = head.slice(1)
  const isGrid =
    columns.length > 1 &&
    lines.length > 1 &&
    columns.every((answer) => answer !== '' && answer.length <= longestAnswer && !/[?:]$/.test(answer)) &&
    new Set(columns).size === columns.length &&
    lines.every(
      ([sentence = '', ...marks]) => /\p{L}/u.test(sentence) && marks.length > 0 && marks.every(isToMark),
    )
  if (!isGrid) return undefined
  const above = [title, head[0]].filter(Boolean).join(' ')
  return {
    ...(above && { title: above }),
    rows: lines.map(([sentence]) => sentence!.replace(/^(?:\d{1,2}(?:\.\d{1,2})*|[a-z])\s?[.)-]+\s*/i, '')),
    columns,
  }
}

const isBlank = (cell: Line[] | undefined) => textOf(cell) === ''

/** What is in a table that only puts things in their place: a name and, at its right or under it, where to write. */
export function linesOf({ rows }: Table): Line[] {
  const [head, ...others] = rows
  // Only room to write.
  if (rows.flat().every(isBlank))
    return Array.from({ length: Math.max(2, rows.length) }, () => ({ text: room }))
  // The names are above, and under each one there is room.
  if (head && head.length > 1 && others.length > 0 && !head.some(isBlank) && others.flat().every(isBlank))
    return head.flatMap((cell) => withRoom(cell))
  return rows.flatMap((row) => [
    ...row.flatMap((cell, at) =>
      isBlank(cell) ? [] : at + 1 < row.length && isBlank(row[at + 1]) ? withRoom(cell) : cell,
    ),
    { text: '' },
  ])
}

const withRoom = (cell: Line[]): Line[] => {
  const lines = cell.filter(({ text }) => text)
  const last = lines.at(-1)!
  return [
    ...lines.slice(0, -1),
    { ...last, text: last.text.includes(room) ? last.text : `${last.text} ${room}` },
  ]
}
