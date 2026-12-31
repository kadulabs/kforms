import { byChange, byDate, byLanguage, byNumber, byPersonEmail, byPersonName } from '@kforms/api'
import {
  type Answers,
  cellsOf,
  type Column,
  columnsOf,
  type Form,
  languageName,
  questionsOf,
  type SentFile,
} from '@kforms/core'
import type { Database } from './database.ts'

export interface Received {
  number: string
  submittedAt: Date
  /** When its person began. Nothing if it is not known. */
  startedAt: Date | null
  /** The last time. Nothing if it never was. */
  changedAt: Date | null
  /** Something that has to be answered can be missing. */
  isTimeOver: boolean
  /** Who has sent it. Nothing if it is not known. */
  person?: { name: string; email: string }
  /** The one in which it was answered. Nothing if the form only had one. */
  language?: string
  version: number
  answers: Answers
  /** What people read in each column. Blank, if it has no answer. */
  texts: string[]
}

/** All that a form has received. */
export interface Table {
  /** The definition of each version, from the last one to the first one. */
  versions: Map<number, Form>
  /** Of all the versions of the form. */
  columns: Column[]
  /** It is known when some of them began. */
  hasStarts: boolean
  hasChanges: boolean
  /** It is known who has sent some of them. */
  hasPeople: boolean
  hasLanguages: boolean
  /** From the last one to the first one. */
  submissions: Received[]
}

export interface Order {
  /** One of the six that are always there, such as `byDate`, or the identifier of a column. */
  by: string
  isDescending: boolean
}

export async function readTable(database: Database, formId: string): Promise<Table> {
  const { rows } = await database.query<
    Omit<Received, 'texts' | 'person' | 'language'> & {
      person: Received['person'] | null
      language: string | null
    }
  >(
    `select number, submitted_at as "submittedAt", started_at as "startedAt", changed_at as "changedAt", is_time_over as "isTimeOver", version, answers, language,
      case when person_id is not null then jsonb_build_object('name', name, 'email', email) end as person
    from submissions left join users on users.id = person_id
    where form_id = $1 order by submitted_at desc, submissions.id desc`,
    [formId],
  )
  // Later, so that no submission has a version that is not here.
  const forms = await readVersions(database, formId)
  const columns = columnsOfAll([...forms.values()])
  const questions = new Map([...forms].map(([version, { pages }]) => [version, questionsOf(pages)]))
  const submissions = rows.map(({ person, language, ...row }) => {
    const cells = new Map(
      questions.get(row.version)!.flatMap((question) => {
        const answer = row.answers[question.id]
        const texts = answer === undefined ? [] : cellsOf(question, answer)
        return columnsOf(question).map(({ id }, index) => [id, texts[index] ?? ''] as const)
      }),
    )
    const texts = columns.map(({ id }) => cells.get(id) ?? '')
    return { ...row, ...(person && { person }), ...(language && { language }), texts }
  })
  return {
    versions: forms,
    columns,
    hasStarts: submissions.some(({ startedAt }) => startedAt),
    hasChanges: submissions.some(({ changedAt }) => changedAt),
    hasPeople: submissions.some(({ person }) => person),
    hasLanguages: submissions.some(({ language }) => language),
    submissions,
  }
}

/** The definition of each version, from the last one to the first one. */
export async function readVersions(database: Database, formId: string): Promise<Map<number, Form>> {
  const { rows } = await database.query<{ number: number; form: Form }>(
    'select number, definition as form from form_versions where form_id = $1 order by number desc',
    [formId],
  )
  return new Map(rows.map(({ number, form }) => [number, form]))
}

/** First the questions of the last version, as they are there. Then the ones that are no longer in it. */
function columnsOfAll(forms: Form[]): Column[] {
  const columns = new Map<string, Column>()
  for (const found of forms.flatMap(({ pages }) => questionsOf(pages)).flatMap(columnsOf)) {
    const column = columns.get(found.id)
    if (!column) columns.set(found.id, { ...found })
    // It has been of two types: what both have is a text.
    else if (column.kind !== found.kind) column.kind = 'text'
  }
  return [...columns.values()]
}

/** What somebody has attached, with the name that its question has now. */
export const filesOf = (
  { versions, columns }: Table,
  { version, answers }: Received,
): { question: string; label: string; file: SentFile }[] =>
  questionsOf(versions.get(version)!.pages)
    .filter(({ id, type }) => type === 'file' && answers[id])
    .flatMap(({ id }) => {
      const { label } = columns.find((column) => column.id === id)!
      return (answers[id] as SentFile[]).map((file) => ({ question: id, label, file }))
    })

/** The submissions that have all the words, in any place. */
export function search({ columns, submissions }: Table, text: string, order: Order): Received[] {
  const words = plain(text).split(/\s+/).filter(Boolean)
  const found = words.length === 0 ? submissions : submissions.filter((each) => hasAll(each, words))
  return inOrder(found, columns, order)
}

function hasAll({ number, person, texts }: Received, words: string[]): boolean {
  const all = plain([number, number.replace('-', ''), person?.name, person?.email, ...texts].join('\n'))
  return words.every((word) => all.includes(word))
}

/** Without accents, and in lowercase. */
const plain = (text: string) => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** What they are put in order by, when it is not a question. */
const usualKeys: Record<string, (each: Received) => string | undefined> = {
  [byNumber]: ({ number }) => number,
  [byChange]: ({ changedAt }) => changedAt?.toISOString(),
  [byPersonName]: ({ person }) => person?.name,
  [byPersonEmail]: ({ person }) => person?.email,
  [byLanguage]: ({ language }) => language && languageName(language),
}

function inOrder(found: Received[], columns: Column[], { by, isDescending }: Order): Received[] {
  const index = columns.findIndex(({ id }) => id === by)
  const usual = usualKeys[by]
  // An old address can ask for something that does not exist: then, the usual order.
  if (index === -1 && !usual) return by === byDate && !isDescending ? found.toReversed() : found
  // The number of a submission is a code, and not an amount: `2678-3N8Q` goes before `5J8R-GK3R`.
  const isText = index === -1 ? by !== byNumber : ['text', 'file'].includes(columns[index]!.kind)
  const keyOf = (each: Received) =>
    (index === -1
      ? usual!(each)
      : isText
        ? each.texts[index]
        : (each.answers[by] as string | number | undefined)) ?? ''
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
