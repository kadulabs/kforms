import type { LostFile, OwnMessage } from '@kaduforms/api'
import type { Answers, Form, SentFile } from '@kaduforms/core'
import { isIt, keysOf, type Which } from './changes.ts'
import { newCode } from './codes.ts'
import { type Connection, type Database, inTransaction } from './database.ts'
import type { Failure } from './invitees.ts'
import type { KeptApart } from './kept-apart.ts'
import { noticesOf } from './parts.ts'
import { emailOf, isRequest } from './requests.ts'

// What who reviews a request and who has sent it write to each other. None of it changes in which state the request is.

/** From who has sent a request, in an hour. */
export const mostInAnHour = 20

export interface ConversationMessage {
  id: string
  at: string
  isOfUnit: boolean
  /** Who of the unit. */
  by?: { id: string; name: string }
  text: string
  sending?: 'waiting' | 'sent' | 'failed'
  failure?: Failure
  /** Its number, if it was a request before. */
  arrivedAs?: string
  /** If it arrived by email. */
  email?: {
    /** From where, if it is not the address that is known. */
    from?: string
    files: (SentFile & { isEmail: boolean })[]
    lost: LostFile[]
  }
}

/** All of them, from the first one. */
export const messagesOf: KeptApart = {
  what: 'jsonb_agg(jsonb_strip_nulls(said) order by at, id)',
  from: `(select submission_id, at, submission_messages.id, jsonb_build_object('id', submission_messages.id, 'at', at, 'isOfUnit', is_of_unit,
      'by', case when writers.id is not null then jsonb_build_object('id', writers.id, 'name', writers.name) end, 'text', text, 'arrivedAs', arrived_as,
      'sending', case when failure is not null then 'failed' when sent_at is not null then 'sent' when send_at is not null then 'waiting' end,
      'failure', failure, 'email', case when email_id is not null then jsonb_build_object('from', sent_from,
        'lost', (select lost from emails where emails.id = email_id),
        'files', (select coalesce(jsonb_agg(jsonb_build_object('id', files.id, 'name', files.name, 'size', size, 'isEmail', is_email) order by files.name, files.id), '[]')
          from files where files.email_id = submission_messages.email_id)) end) as said
    from submission_messages left join users as writers on writers.id = written_by) as conversation`,
}

/** In a query that has the submission and its form: it is a request that can be read, and its person is already in contact with the unit. */
export const canWrite = `(${isRequest} and trashed_at is null and stopped_at is null and (emailed_from is not null
  or exists (select from submission_messages where submission_id = submissions.id)))`

/** What its person reads. Who of the unit has written it is not said. */
export const ownMessages = (messages: ConversationMessage[]): OwnMessage[] =>
  messages.map(({ id, at, text, isOfUnit, arrivedAs, email }) => {
    const files = (email?.files ?? []).flatMap(({ name, isEmail }) => (isEmail ? [] : [name]))
    return {
      id,
      at,
      text,
      ...(!isOfUnit && { isYours: true }),
      ...(arrivedAs && { arrivedAs }),
      ...(email?.from && { from: email.from }),
      ...(files.length > 0 && { files }),
    }
  })

interface Written {
  text: string
  /** The last one that was being seen. */
  after?: string | undefined
}

/** Whether nobody has written anything else meanwhile. The submission has to be locked. */
async function isLast(
  connection: Connection,
  submissionId: string,
  after: string | undefined,
): Promise<boolean> {
  const { rows } = await connection.query<{ id: string }>(
    'select id from submission_messages where submission_id = $1 order by at desc, id desc limit 1',
    [submissionId],
  )
  return rows[0]?.id === after
}

interface Place {
  formId: string
  number: string
}

/**
 * Who reviews it writes to who has sent it. It arrives by email if it is known where, and it is always in the page of the request.
 */
export async function writeToPerson(
  database: Database,
  { formId, number, personId }: Place & { personId: string },
  { text, after }: Written,
  sendsEmail: boolean,
): Promise<'not_found' | 'changed' | 'unreachable' | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{
      id: string
      formThen: Form
      answers: Answers
      isNamed: boolean
      hasCode: boolean
      accountEmail: string | null
      deliveredTo: string | null
      emailedFrom: string | null
    }>(
      `select submissions.id, definition as "formThen", answers, person_id is not null as "isNamed", reply_code is not null as "hasCode",
        case when is_email_verified then email end as "accountEmail", delivered_to as "deliveredTo", emailed_from as "emailedFrom"
      from submissions join forms on forms.id = form_id
        join form_versions on form_versions.form_id = forms.id and form_versions.number = version
        left join users on users.id = person_id
      where forms.id = $1 and submissions.number = $2 and ${isRequest} for update of submissions`,
      [formId, number],
    )
    if (!rows[0]) return 'not_found'
    const { id, isNamed, hasCode, ...found } = rows[0]
    const email = sendsEmail ? emailOf({ ...found, isNamed }) : undefined
    if (!isNamed && !hasCode && !email) return 'unreachable'
    if (!(await isLast(connection, id, after))) return 'changed'
    await connection.query(
      `insert into submission_messages (submission_id, is_of_unit, written_by, text, email, send_at)
      values ($1, true, $2, $3, $4, case when $4::text is not null then now() end)`,
      [id, personId, text.trim(), email],
    )
    await connection.query(
      `update submissions set unanswered_since = null, email_code = coalesce(email_code, $2), reply_code = coalesce(reply_code, $3)
      where id = $1`,
      [id, newCode(), isNamed ? undefined : newCode()],
    )
    return undefined
  })
}

/** What its person has written does not need an answer. Not if it has written something else meanwhile. */
export async function settleMessages(
  database: Database,
  { formId, number }: Place,
  after: string | undefined,
): Promise<'not_found' | 'changed' | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ id: string }>(
      'select id from submissions where form_id = $1 and number = $2 for update',
      [formId, number],
    )
    if (!rows[0]) return 'not_found'
    if (!(await isLast(connection, rows[0].id, after))) return 'changed'
    await connection.query('update submissions set unanswered_since = null where id = $1', [rows[0].id])
    return undefined
  })
}

interface FromPerson {
  text: string
  /** If it has arrived by email: when, and from where if that address was not known. */
  email?: { id: string; at?: Date | undefined; from?: string | undefined }
}

/** Keep what who has sent a request writes about it, and tell who reviews it. */
export async function keepFromPerson(
  connection: Connection,
  submissionId: string,
  { text, email }: FromPerson,
): Promise<void> {
  await connection.query(
    `with written as (
      insert into submission_messages (submission_id, is_of_unit, text, email_id, sent_from, at)
      values ($1, false, $2, $3, $4, coalesce($5, clock_timestamp()))
    ), waiting as (
      update submissions set unanswered_since = coalesce(unanswered_since, now()) where id = $1 returning form_id, answers
    )
    update notices set messages = messages + 1 ${noticesOf('waiting')}`,
    [submissionId, text, email?.id, email?.from, email?.at],
  )
}

/** Who has sent it writes in its page to who reviews it. */
export async function writeToUnit(
  database: Database,
  which: Which,
  { text, after }: Written,
): Promise<'not_found' | 'closed' | 'changed' | 'too_many_requests' | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ id: string; canWrite: boolean; isTooMany: boolean }>(
      `select submissions.id, ${canWrite} as "canWrite", (
        select count(*) >= ${mostInAnHour} from submission_messages
        where submission_id = submissions.id and not is_of_unit and at > now() - interval '1 hour'
      ) as "isTooMany"
      from submissions join forms on forms.id = form_id where ${isIt} for update of submissions`,
      keysOf(which),
    )
    if (!rows[0]) return 'not_found'
    const { id, canWrite: isPossible, isTooMany } = rows[0]
    if (!isPossible) return 'closed'
    if (isTooMany) return 'too_many_requests'
    if (!(await isLast(connection, id, after))) return 'changed'
    await keepFromPerson(connection, id, { text: text.trim() })
    return undefined
  })
}
