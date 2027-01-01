import {
  type DeliveredSheet,
  type DeliverySheet,
  type FormState,
  mostTold,
  type SheetToDeliver,
} from '@kaduforms/api'
import {
  answerLines,
  type Answers,
  canBeDelivered,
  deliveryColumnsOf,
  filledIn,
  type Form,
  isCalculated,
  isSame,
  problemText,
  type Question,
  questionsOf,
  readDeliveryRow,
  readEmail,
} from '@kaduforms/core'
import { createHash } from 'node:crypto'
import { setImmediate } from 'node:timers/promises'
import { newCode } from './codes.ts'
import { type Connection, type Database, inTransaction } from './database.ts'
import { deliveryHeadingsIn } from './downloads/sheet.ts'
import { state } from './forms.ts'
import { leftToday } from './invitees.ts'
import { readVersions } from './received.ts'
import { newNumber } from './submissions.ts'
import { calculateAgain } from './team.ts'
import { checkerToday } from './today.ts'

// A form that nobody answers: who manages it writes one submission for each person, in a spreadsheet, and each person reads its
// own. First it is only told what would be given; then, if nothing else has changed, it is kept.

/** What is looked at before letting others pass. */
const rowsAtOnce = 200

/** What can be written, with the titles of the file that is downloaded. */
async function readSheet(connection: Connection, formId: string) {
  const versions = await readVersions(connection, formId)
  const [latest] = versions
  const headings = deliveryHeadingsIn([...versions.values()])
  return {
    version: latest?.[0],
    form: latest?.[1],
    columns: latest
      ? deliveryColumnsOf(latest[1]).map((column) => ({ ...column, heading: headings.get(column.id)! }))
      : [],
  }
}

export async function readDeliverySheet(database: Database, formId: string): Promise<DeliverySheet> {
  const { form, columns } = await readSheet(database, formId)
  return {
    columns: columns.map(({ id, heading, question }) => ({
      id,
      heading,
      isRequired: question.required ?? false,
    })),
    notInSheet: (form ? questionsOf(form.pages) : [])
      .filter((question) => !canBeDelivered(question) && !isCalculated(question))
      .map(({ label }) => label),
  }
}

/** One that there already is. */
interface Kept {
  id: string
  number: string
  answers: Answers
  /** Nothing if its person has sent it. */
  email: string | null
}

interface Delivery {
  email: string
  answers: Answers
  /** What it changes, if it was already there. */
  kept?: Kept
}

type Problem = DeliveredSheet['problems'][number]

/** Why nothing can be given now. */
type Refusal = 'not_delivered' | 'other_columns'

interface Where {
  timeZone: string
  /** How many emails each person can ask for in a day. Nothing if there is no server of email. */
  mostEmails: number | undefined
}

/** With what somebody has seen, if it is still the same, it is kept. */
export async function deliver(
  database: Database,
  { formId, personId }: { formId: string; personId: string },
  { columns, rows, seen, isTold = false }: SheetToDeliver,
  { timeZone, mostEmails }: Where,
): Promise<DeliveredSheet | { refused: Refusal }> {
  const { version, form, columns: offered } = await readSheet(database, formId)
  if (!form || !version || !(await isDelivered(database, formId))) return { refused: 'not_delivered' }
  if (columns.some((column) => !offered.some(({ id }) => id === column))) return { refused: 'other_columns' }
  const asked = rows.map(({ email, number, cells }) => ({
    written: email.trim(),
    email: readAddress(email),
    number: number?.trim().toUpperCase() ?? '',
    cells: Object.fromEntries(
      columns.flatMap((column, place) => {
        const cell = cells[place] ?? undefined
        return cell === undefined ? [] : [[column, cell]]
      }),
    ),
  }))
  const { byNumber, byEmail } = await readKept(database, formId, asked)
  const questions = new Map(questionsOf(form.pages).map((question) => [question.id, question]))
  const told = new Set<string>()
  const given = new Map<string, Answers[]>()
  const deliveries: Delivery[] = []
  const problems: Problem[] = []
  const check = checkerToday(form, timeZone)
  let same = 0
  for (const [index, { written, email, number, cells }] of asked.entries()) {
    // With thousands of them, the others also have to be attended.
    // oxlint-disable-next-line no-await-in-loop -- They go one after another: it is only to let others pass.
    if (index % rowsAtOnce === rowsAtOnce - 1) await setImmediate()
    const isWrong = (problem: string, label?: string) =>
      problems.push({ row: index, of: written || number, ...(label && { label }), problem })
    const kept = number ? byNumber.get(number) : undefined
    const wrong = wrongIn({ written, email, number, kept, isRepeated: told.has(number) })
    if (wrong) {
      isWrong(wrong)
      continue
    }
    const to = kept?.email ?? email!
    if (kept) told.add(number)
    const { values, notAsked } = readDeliveryRow(form, kept?.answers ?? {}, cells)
    const checked = check(values)
    for (const question of notAsked) isWrong(text.notAsked, questions.get(question)?.label)
    for (const { question = '', ...problem } of checked.problems) {
      const its = questions.get(question)
      // Nobody could write it here.
      if (problem.code === 'missing' && its && !canBeDelivered(its)) continue
      isWrong(problem.code === 'stopped' ? text.stopped : problemText(problem, its), its?.label)
    }
    const { answers } = checked
    if (kept) {
      if (isSame(kept.answers, answers)) same += 1
      else deliveries.push({ email: to, answers, kept })
      continue
    }
    const others = given.get(to) ?? []
    given.set(to, [...others, answers])
    if (others.some((other) => isSame(other, answers))) isWrong(text.twice)
    // To upload the same file again, with some more, does not give anything twice.
    else if (byEmail.get(to)?.some((other) => isSame(other.answers, answers))) same += 1
    else deliveries.push({ email: to, answers })
  }
  const added = deliveries.filter(({ kept }) => !kept)
  const digest = digestOf(version, deliveries)
  const left = mostEmails === undefined ? undefined : await leftToday(database, personId, mostEmails)
  // Without telling some of them, nobody would know which ones.
  const canBeTold = left !== undefined && added.length <= left
  const canBeSaved = seen === digest && problems.length === 0 && deliveries.length > 0
  const place = { formId, version, personId, form, isTold }
  return {
    isSaved: canBeSaved && (!isTold || canBeTold) && (await keep(database, place, deliveries)),
    seen: digest,
    ...(left !== undefined && { left }),
    added: added.length,
    changed: deliveries.length - added.length,
    deliveries: deliveries.slice(0, mostTold).map(({ email, kept, answers }) => ({
      email,
      ...(kept && { number: kept.number }),
      changed: readChanged([...questions.values()], kept?.answers ?? {}, answers),
    })),
    withoutAccount: await countWithoutAccount(
      database,
      added.map(({ email }) => email),
    ),
    same,
    wrong: problems.length,
    problems: problems.slice(0, mostTold),
  }
}

const text = {
  noEmail: 'Falta el correo de la persona.',
  notAnEmail: 'El correo no está bien escrito.',
  unknown: 'Ninguna respuesta tiene ese número. Si es para alguien nuevo, deja el número en blanco.',
  sentByItsPerson: 'La envió la propia persona: desde aquí no se puede cambiar.',
  ofAnother: 'Ese número es de otro correo. Para dárselo a otra persona, deja el número en blanco.',
  numberTwice: 'Ese número está en dos filas. Deja sólo una.',
  twice: 'Hay otra fila igual para la misma persona. Deja sólo una.',
  notAsked: 'Con lo demás que dice la fila, aquí no se pregunta. Déjala en blanco.',
  stopped: 'Con lo que dice esta fila, el formulario no deja seguir.',
}

/** What does not let it be known whose it is, or what it changes. */
function wrongIn({
  written,
  email,
  number,
  kept,
  isRepeated,
}: {
  written: string
  email: string | undefined
  number: string
  kept: Kept | undefined
  isRepeated: boolean
}): string | undefined {
  if (written && !email) return text.notAnEmail
  if (!number) return written ? undefined : text.noEmail
  if (!kept) return text.unknown
  if (kept.email === null) return text.sentByItsPerson
  if (email && email !== kept.email) return text.ofAnother
  return isRepeated ? text.numberTwice : undefined
}

/** In an address, nobody tells capital letters from the others. */
const readAddress = (written: string) => readEmail(written)?.toLowerCase()

async function isDelivered(database: Database, formId: string): Promise<boolean> {
  const { rows } = await database.query<{ state: FormState }>(
    `select ${state} as state from forms where id = $1`,
    [formId],
  )
  return rows[0]?.state === 'delivered'
}

/** The ones of those numbers, and all the ones of those people. */
async function readKept(
  database: Database,
  formId: string,
  asked: { email: string | undefined; number: string }[],
) {
  const { rows } = await database.query<Kept>(
    `select id, number, answers, delivered_to as email from submissions
    where form_id = $1 and (number = any($2) or delivered_to = any($3))`,
    [
      formId,
      asked.map(({ number }) => number).filter(Boolean),
      asked.map(({ email }) => email).filter((email) => email !== undefined),
    ],
  )
  return {
    byNumber: new Map(rows.map((row) => [row.number, row])),
    byEmail: Map.groupBy(rows, ({ email }) => email),
  }
}

/** Nobody has signed in with that address, or it has not been checked. */
async function countWithoutAccount(database: Database, emails: string[]): Promise<number> {
  const all = [...new Set(emails)]
  const { rows } = await database.query<{ total: number }>(
    `select count(distinct lower(email))::integer as total from users
    where is_email_verified and lower(email) = any($1)`,
    [all],
  )
  return all.length - rows[0]!.total
}

/** What would be kept, to know later whether it is still the same. */
const digestOf = (version: number, deliveries: Delivery[]) =>
  createHash('sha256')
    .update(
      JSON.stringify([version, ...deliveries.map(({ email, answers, kept }) => [email, answers, kept])]),
    )
    .digest('base64url')

/** In the order of the form. */
const readChanged = (questions: Question[], before: Answers, after: Answers) =>
  questions.flatMap((question) => {
    const [was, is] = [before, after].map((answers) =>
      filledIn([question], answers).map(({ answer }) => answerLines(question, answer)),
    )
    if (isSame(was, is)) return []
    return [{ label: question.label, ...(was?.[0] && { before: was[0] }), ...(is?.[0] && { after: is[0] }) }]
  })

interface Place {
  formId: string
  version: number
  personId: string
  form: Form
  /** The new ones are told to their people by email. */
  isTold: boolean
}

/** Somebody has changed one of them or the form meanwhile, or a number was already of another one. */
class NotAsItWas extends Error {}

/** All of them, or none. */
async function keep(database: Database, place: Place, deliveries: Delivery[]): Promise<boolean> {
  const added = deliveries.filter(({ kept }) => !kept)
  const changed = deliveries.flatMap(({ answers, kept }) =>
    kept ? [{ id: kept.id, before: kept.answers, answers }] : [],
  )
  try {
    await inTransaction(database, async (connection) => {
      await add(connection, place, added)
      if (place.isTold) await tell(connection, place)
      await change(connection, place, changed)
    })
  } catch (error) {
    if (error instanceof NotAsItWas) return false
    throw error
  }
  // What the unit has filled in of them can be calculated with what they say.
  if (place.form.team) for (const { id } of changed) await calculateAgain(database, id)
  return true
}

/** In the table they are in the order of the sheet, and the last one that arrived is the first one. */
async function add(
  connection: Connection,
  { formId, version, personId, isTold }: Place,
  added: Delivery[],
): Promise<void> {
  const { rowCount } = await connection.query(
    `with given as (
      select * from jsonb_to_recordset($1::jsonb) as each (email text, number text, code text, place integer, answers jsonb)
    ), known as (
      select distinct on (lower(email)) lower(email) as email, id from users where is_email_verified order by lower(email), id
    )
    insert into submissions (key, form_id, version, answers, number, submitted_at, delivered_to, delivered_by, person_id,
      notice_asked_at, notice_asked_by, reply_code)
    select gen_random_uuid(), forms.id, $3, answers, given.number, now() - place * interval '1 microsecond', given.email, $4, known.id,
      case when $5 then now() end, case when $5 then $4::uuid end, case when $5 and known.id is null then code end
    from given join forms on forms.id = $2 and published_version = $3 and ${state} = 'delivered'
      left join known on known.email = given.email
    on conflict do nothing`,
    [
      JSON.stringify(
        added.map(({ email, answers }, place) => ({
          email,
          answers,
          place,
          number: newNumber(),
          code: newCode(),
        })),
      ),
      formId,
      version,
      personId,
      isTold,
    ],
  )
  if (rowCount !== added.length) throw new NotAsItWas()
}

/** The ones that have just been added. Within a transaction, it is always the same hour. */
const tell = (connection: Connection, { formId, personId }: Place) =>
  connection.query(
    `insert into reply_emails (submission_id, email, sent_by, about)
    select id, delivered_to, $2, 'delivery' from submissions where form_id = $1 and notice_asked_at = now()`,
    [formId, personId],
  )

async function change(
  connection: Connection,
  { version, personId }: Place,
  changed: { id: string; before: Answers; answers: Answers }[],
): Promise<void> {
  const { rowCount } = await connection.query(
    `with given as (
      select * from jsonb_to_recordset($1::jsonb) as each (id uuid, before jsonb, answers jsonb)
    )
    update submissions set answers = given.answers, version = $2, changed_at = now(), delivered_by = $3
    from given where submissions.id = given.id and submissions.answers = given.before`,
    [JSON.stringify(changed), version, personId],
  )
  if (rowCount !== changed.length) throw new NotAsItWas()
}

/** What was written for somebody before it had an account is of its account since now. */
export async function claimDeliveries(database: Database, personId: string, email: string): Promise<void> {
  await database.query(
    'update submissions set person_id = $1 where delivered_to = lower($2) and person_id is null',
    [personId, email],
  )
}
