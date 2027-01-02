import {
  type Answer,
  type Answers,
  type Form,
  type Places,
  placesIn,
  type Question,
  withPlacesLeft,
} from '@kaduforms/core'
import { type Connection, type Database, inTransaction } from './database.ts'

// An option can have only some places. They are counted each time, with what has been sent: while somebody is answering, none is
// kept for it. What is denied, withdrawn or removed leaves its own free. The limits are the ones of the form that is published now.

/** What somebody sends, or sent before. */
interface Own {
  /** The identifier of the submission, or the key with which it was sent. Its places do not count as taken. */
  id: string
  /** What it had chosen. Nobody loses a place that it already had, even if now there are fewer. */
  before?: Answers
}

/** How many there are. Nothing if all the options of the form can be chosen by everybody. */
async function findPlaces(connection: Connection, formId: string): Promise<Places | undefined> {
  const { rows } = await connection.query<{ question: Question }>(
    `select jsonb_path_query(definition, '$.pages[*].blocks[*].questions[*] ? (exists (@.options[*].places) || @.expected == "once")') as question
    from forms join form_versions on form_id = forms.id and number = published_version
    where forms.id = $1`,
    [formId],
  )
  return rows.length > 0 ? placesIn(rows.map(({ question }) => question)) : undefined
}

/** How many are left. Nothing if all the options can be chosen by everybody. */
export async function findPlacesLeft(
  connection: Connection,
  formId: string,
  own?: Own,
): Promise<Places | undefined> {
  const places = await findPlaces(connection, formId)
  if (!places) return undefined
  const { rows } = await connection.query<{ question: string; option: string; taken: number }>(
    `select question, chosen ->> 'option' as option, count(*)::int as taken
    from submissions, unnest($2::text[]) as question, jsonb_path_query(answers -> question, 'lax $[*]') as chosen
    where form_id = $1 and state is distinct from 'denied' and state is distinct from 'withdrawn'
      and ($3::uuid is null or $3 not in (submissions.id, key))
    group by question, chosen ->> 'option'`,
    [formId, Object.keys(places), own?.id],
  )
  const taken = new Map(rows.map((row) => [`${row.question} ${row.option}`, row.taken]))
  const leftOf = (question: string, option: string, total: number) => {
    const isOwn = chosenIn(own?.before?.[question]).includes(option)
    return Math.max(total - (taken.get(`${question} ${option}`) ?? 0), isOwn ? 1 : 0)
  }
  return Object.fromEntries(
    Object.entries(places).map(([question, options]) => [
      question,
      Object.fromEntries(
        Object.entries(options).map(([option, total]) => [option, leftOf(question, option, total)]),
      ),
    ]),
  )
}

/** The form, with what is left now of each option. */
export async function withPlacesNow(
  connection: Connection,
  form: Form,
  formId: string,
  own?: Own,
): Promise<Form> {
  const left = await findPlacesLeft(connection, formId, own)
  return left ? withPlacesLeft(form, left) : form
}

/** One or several: the identifiers of the options. */
const chosenIn = (answer: Answer | undefined): string[] =>
  [answer].flat().flatMap((each) => {
    const option = Object(each).option as unknown
    return typeof option === 'string' ? [option] : []
  })

const hasRoom = (left: Places, answers: Answers) =>
  Object.entries(left).every(([question, options]) =>
    chosenIn(answers[question]).every((option) => options[option] !== 0),
  )

/** What is left, and until the transaction ends nobody else takes it: who wants the same thing waits here. */
export async function holdPlacesLeft(connection: Connection, formId: string, own?: Own) {
  // Almost no form has them, and then nobody has to wait.
  if (!(await findPlaces(connection, formId))) return undefined
  await connection.query('select from forms where id = $1 for no key update', [formId])
  return findPlacesLeft(connection, formId, own)
}

/** Keep what somebody has answered if there are places for what it chooses, and nobody takes them in the meantime. */
export async function ifThereIsRoom<Result>(
  database: Database,
  formId: string,
  { answers, ...own }: Own & { answers: Answers },
  keep: (connection: Connection) => Promise<Result>,
): Promise<Result | 'full'> {
  const places = await findPlaces(database, formId)
  const isLimited = Object.entries(places ?? {}).some(([question, options]) =>
    chosenIn(answers[question]).some((option) => option in options),
  )
  if (!isLimited) return keep(database)
  return inTransaction(database, async (connection) => {
    const left = await holdPlacesLeft(connection, formId, own)
    return left && !hasRoom(left, answers) ? 'full' : keep(connection)
  })
}
