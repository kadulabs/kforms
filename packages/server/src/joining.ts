import type { JoinedRequest } from '@kaduforms/api'
import { type Answered, readAnswered } from './by-email.ts'
import { newCode } from './codes.ts'
import { type Database, inTransaction } from './database.ts'
import { type Parts, isSeenWith, toParameter } from './parts.ts'
import { whatIsNew } from './read-email.ts'
import { settleNotices } from './removals.ts'
import { isRequest } from './requests.ts'

// Somebody writes another email about something that it had already asked: there are two requests, and only one thing to do.

/**
 * What a request has to be to become a message of another one: an email, and nothing else. What has been decided, corrected or filled
 * in of it would be lost. In a query that has the submission and its form.
 */
const isJoinable = `(${isRequest} and emailed_from is not null and (submissions.state is null or submissions.state = 'reviewing')
  and coalesce(team_answers, '{}') = '{}'
  and exists (select from emails where submission_id = submissions.id
    and not exists (select from submission_messages where email_id = emails.id))
  and not exists (select from state_changes where submission_id = submissions.id and state <> 'reviewing')
  and not exists (select from amendments where submission_id = submissions.id))`

interface Place {
  formId: string
  number: string
}

export async function canBeJoined(database: Database, { formId, number }: Place): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from submissions join forms on forms.id = form_id where form_id = $1 and submissions.number = $2 and ${isJoinable}`,
    [formId, number],
  )
  return rowCount === 1
}

interface Joining extends Place {
  /** The number of the other one. */
  into: string
  personId: string
  /** The ones that who asks can see: both have to be among them. */
  parts: Parts
}

/** What the first one said is now among the messages of the other one, with what came with it and with its notes. It is not undone. */
export async function joinRequests(
  database: Database,
  { formId, number, into, personId, parts }: Joining,
): Promise<'not_found' | 'changed' | 'unknown_request' | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{
      id: string
      number: string
      isJoinable: boolean
      emailedFrom: string | null
    }>(
      `select submissions.id, submissions.number, emailed_from as "emailedFrom", ${isJoinable} as "isJoinable"
      from submissions join forms on forms.id = form_id
      where form_id = $1 and submissions.number in ($2, $3) and ${isRequest} and trashed_at is null and ${isSeenWith('$4')}
      order by submissions.id for update of submissions`,
      [formId, number, into, toParameter(parts)],
    )
    const from = rows.find((row) => row.number === number)
    const other = rows.find((row) => row.number === into)
    if (!from) return 'not_found'
    if (!other || other === from) return 'unknown_request'
    if (!from.isJoinable) return 'changed'
    const { known } = (await readAnswered(connection, other.id))!
    const ids = [from.id, other.id]
    const { rows: emails } = await connection.query<{ id: string; text: string }>(
      `select id, text from emails where submission_id = $1
        and not exists (select from submission_messages where email_id = emails.id)`,
      [from.id],
    )
    const [email] = emails
    await connection.query(
      `insert into submission_messages (submission_id, at, is_of_unit, text, email_id, sent_from, arrived_as)
      select $2, submitted_at, false, $3, $4, $5, number from submissions where id = $1`,
      [
        ...ids,
        whatIsNew(email!.text),
        email!.id,
        known.includes(from.emailedFrom!.toLowerCase()) ? undefined : from.emailedFrom,
      ],
    )
    // Nobody has answered what it said, unless somebody had written after it.
    await connection.query(
      `update submissions as other set email_code = coalesce(other.email_code, $3), unanswered_since = least(other.unanswered_since,
        case when exists (select from submission_messages where submission_id = $1 and is_of_unit) then joined.unanswered_since
          else coalesce(joined.unanswered_since, joined.submitted_at) end)
      from submissions as joined where joined.id = $1 and other.id = $2`,
      [...ids, newCode()],
    )
    for (const [table, column] of whatItHas)
      await connection.query(`update ${table} set ${column} = $2 where ${column} = $1`, ids)
    await connection.query(
      `insert into joined_requests (number, submission_id, reply_code, email_code, emailed_from, joined_by)
      select number, $2, reply_code, email_code, emailed_from, $3 from submissions where id = $1`,
      [...ids, personId],
    )
    await connection.query('delete from submissions where id = $1', [from.id])
    await settleNotices(connection, formId)
    return undefined
  })
}

/** What goes with it to the other one. The rest goes away. */
const whatItHas = [
  ['submission_messages', 'submission_id'],
  ['submission_notes', 'submission_id'],
  ['emails', 'submission_id'],
  ['emails', 'answers_to'],
  ['files', 'submission_id'],
  ['joined_requests', 'submission_id'],
  ['submissions', 'after_id'],
] as const

/**
 * Where a request is now, for who still has its old link. It only leads to the other one if both are of the same person: with it, all
 * that the other one says can be read.
 */
export async function findJoined(database: Database, code: string): Promise<JoinedRequest | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{
      number: string
      emailedFrom: string
      id: string
      hasAccount: boolean
      code: string | null
    }>(
      `select joined_requests.number, joined_requests.emailed_from as "emailedFrom", submissions.id, person_id is not null as "hasAccount",
        submissions.reply_code as code
      from joined_requests join submissions on submissions.id = submission_id join forms on forms.id = form_id
      where joined_requests.reply_code = $1 and stopped_at is null`,
      [code],
    )
    if (!rows[0]) return undefined
    const { id, number, emailedFrom, hasAccount, code: other } = rows[0]
    const found = await readAnswered(connection, id)
    return (
      found && {
        error: 'joined' as const,
        number,
        into: found.number,
        ...(isOf(found, emailedFrom) &&
          (hasAccount ? { address: `/sent/${found.number}` } : other && { address: `/reply/${other}` })),
      }
    )
  })
}
const isOf = ({ known }: Answered, address: string) => known.includes(address.toLowerCase())
