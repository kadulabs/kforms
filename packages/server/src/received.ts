import { byDate, byNumber } from '@kforms/api'
import { type AnswerKind, type Answers, answerLines, type Form, kindOf, questionsOf } from '@kforms/core'
import type { Database } from './database.ts'

/** A question, in any of the versions of the form. */
export interface Column {
  id: string
  label: string
  kind: AnswerKind
}

export interface Received {
  number: string
  submittedAt: Date
  version: number
  answers: Answers
  /** What people read in each column. Blank, if it has no answer. */
  texts: string[]
}

/** All that a form has received. */
export interface Table {
  /** The definition of each version, from the last one to the first one. */
  versions: Map<number, Form>
  columns: Column[]
  /** From the last one to the first one. */
  submissions: Received[]
}

export interface Order {
  /** `byDate`, `byNumber` or the identifier of a question. */
  by: string
  isDescending: boolean
}

export async function readTable(database: Database, formId: string): Promise<Table> {
  const { rows } = await database.query<Omit<Received, 'texts'>>(
    `select number, submitted_at as "submittedAt", version, answers
    from submissions where form_id = $1 order by submitted_at desc, id desc`,
    [formId],
  )
  // Later, so that no submission has a version that is not here.
  const versions = await database.query<{ number: number; form: Form }>(
    'select number, definition as form from form_versions where form_id = $1 order by number desc',
    [formId],
  )
  const forms = new Map(versions.rows.map(({ number, form }) => [number, form]))
  const columns = columnsOf([...forms.values()])
  const questions = new Map(
    [...forms].map(([version, { pages }]) => [version, new Map(questionsOf(pages).map((q) => [q.id, q]))]),
  )
  const submissions = rows.map((row) => {
    const answered = questions.get(row.version)!
    const texts = columns.map(({ id }) => {
      const [question, answer] = [answered.get(id), row.answers[id]]
      return question && answer !== undefined ? answerLines(question, answer).join(', ') : ''
    })
    return { ...row, texts }
  })
  return { versions: forms, columns, submissions }
}

/** First the questions of the last version, as they are there. Then the ones that are no longer in it. */
function columnsOf(forms: Form[]): Column[] {
  const columns = new Map<string, Column>()
  for (const question of forms.flatMap(({ pages }) => questionsOf(pages))) {
    const { id, label } = question
    const kind = kindOf(question)
    const column = columns.get(id)
    if (!column) columns.set(id, { id, label, kind })
    // It has been of two types: what both have is a text.
    else if (column.kind !== kind) column.kind = 'text'
  }
  return [...columns.values()]
}

/** The submissions that have all the words, in any place. */
export function search({ columns, submissions }: Table, text: string, order: Order): Received[] {
  const words = plain(text).split(/\s+/).filter(Boolean)
  const found = words.length === 0 ? submissions : submissions.filter((each) => hasAll(each, words))
  return inOrder(found, columns, order)
}

function hasAll({ number, texts }: Received, words: string[]): boolean {
  const all = plain([number, number.replace('-', ''), ...texts].join('\n'))
  return words.every((word) => all.includes(word))
}

/** Without accents, and in lowercase. */
const plain = (text: string) => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

function inOrder(found: Received[], columns: Column[], { by, isDescending }: Order): Received[] {
  const index = columns.findIndex(({ id }) => id === by)
  // An old address can ask for something that does not exist: then, the usual order.
  if (index === -1 && by !== byNumber) return by === byDate && !isDescending ? found.toReversed() : found
  // The number of a submission is a code, and not an amount: `2678-3N8Q` goes before `5J8R-GK3R`.
  const isText = index !== -1 && columns[index]!.kind === 'text'
  const keyOf = ({ number, texts, answers }: Received) =>
    (index === -1 ? number : isText ? texts[index] : (answers[by] as string | number | undefined)) ?? ''
  return found
    .map((each) => ({ each, key: keyOf(each) }))
    .toSorted((a, b) => {
      // Without an answer, always at the end.
      if (a.key === '' || b.key === '') return Number(a.key === '') - Number(b.key === '')
      const difference = isText
        ? alphabet.compare(`${a.key}`, `${b.key}`)
        : a.key < b.key
          ? -1
          : +(a.key > b.key)
      return isDescending ? -difference : difference
    })
    .map(({ each }) => each)
}
