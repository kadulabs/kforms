import { randomInt } from 'node:crypto'
import { checkAnswers } from '@kforms/core'
import type { Database } from './database.ts'
import { findForm } from './forms.ts'

export interface Sent {
  /** The version that was open. It can be other than the one that is published now. */
  version: number
  /** The browser chooses it, and repeats it if it does not know whether it arrived. */
  key: string
  answers: Record<string, unknown>
}

export interface Receipt {
  number: string
  submittedAt: Date
}

type Result =
  | { receipt: Receipt; isNew: boolean }
  | { refused: 'not_found' | 'invalid_answers' | 'closed' | 'key_already_used' }

/** Check the answers again and keep them. To send the same thing twice gives the same number. */
export async function submit(database: Database, slug: string, sent: Sent): Promise<Result> {
  const found = await findForm(database, slug, sent.version)
  if (!found) return { refused: 'not_found' }
  const { answers, problems } = checkAnswers(found.form, sent.answers)
  if (problems.length > 0) return { refused: 'invalid_answers' }

  const values = [sent.key, found.formId, found.version, JSON.stringify(answers)]
  const created = await database.query<Receipt>(
    `with created as (
      insert into submissions (key, form_id, version, answers, number)
      select $1, id, $3, $4, $5 from forms where id = $2 and closed_at is null
      on conflict do nothing returning form_id, number, submitted_at
    ), counted as (
      update notices set pending = pending + 1 from created where notices.form_id = created.form_id
    )
    select number, submitted_at as "submittedAt" from created`,
    [...values, newNumber()],
  )
  if (created.rows[0]) return { receipt: created.rows[0], isNew: true }

  // If it had already arrived, it has its number, also when the form has been closed since then.
  const earlier = await database.query<Receipt & { isSame: boolean }>(
    `select number, submitted_at as "submittedAt",
      form_id = $2 and version = $3 and answers = $4::jsonb as "isSame"
    from submissions where key = $1`,
    values,
  )
  const [first] = earlier.rows
  if (first?.isSame)
    return { receipt: { number: first.number, submittedAt: first.submittedAt }, isNew: false }
  if (first) return { refused: 'key_already_used' }
  if (found.isClosed) return { refused: 'closed' }
  // Then it was the number that somebody had, or it has just been closed.
  return submit(database, slug, sent)
}

/** Without vowels, so that it is never a word, and without the signs that are confused when they are read aloud or written. */
const alphabet = '23456789BCDFGHJKMNPQRSTVWXYZ'

/** `K7QM-2VXD`: it can be said on the phone, and it does not tell how many there are. */
function newNumber(): string {
  const signs = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)])
  return `${signs.slice(0, 4).join('')}-${signs.slice(4).join('')}`
}
