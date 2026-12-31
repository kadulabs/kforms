import {
  acceptedIn,
  type Answer,
  type Form,
  gistOf,
  questionsOf,
  scoreOf,
  withAccepted,
  withoutAccepted,
} from '@kaduforms/core'
import { type Connection, type Database, inTransaction } from './database.ts'
import { asJson, replaceDraft } from './editing.ts'

interface Version {
  number: number
  form: Form
  /** As it was published, if what is right has been corrected later. */
  original: Form | null
}

const later = ({ form, original }: Version, question: string) =>
  original ? acceptedIn(form, question, original) : []

/** The gists of what has been accepted for a question after it was published. */
export async function readAccepted(
  database: Database,
  formId: string,
  question: string,
): Promise<Set<string>> {
  const { rows } = await database.query<Version>(
    'select number, definition as form, original from form_versions where form_id = $1 and original is not null',
    [formId],
  )
  return new Set(rows.flatMap((version) => later(version, question)))
}

interface Accepting {
  formId: string
  question: string
  answer: string
  /** If not, it was accepted before, and no longer is. */
  isAccepted: boolean
  personId: string
}

/**
 * That an answer is also right, for who has already answered, for who answers later, and in what is being edited. It returns how
 * many answers have other points.
 */
export async function accept(
  database: Database,
  { formId, question, answer, isAccepted, personId }: Accepting,
): Promise<number> {
  return inTransaction(database, async (connection) => {
    // Nobody publishes nor edits meanwhile.
    const { rows: drafts } = await connection.query<{ draft: Form }>(
      'select draft from forms where id = $1 for update',
      [formId],
    )
    const { rows: versions } = await connection.query<Version>(
      'select number, definition as form, original from form_versions where form_id = $1 order by number',
      [formId],
    )
    // The ones that were published after it was accepted already had it.
    const first = versions.findIndex((version) => later(version, question).includes(gistIn(version.form)))
    const change = (form: Form) => (isAccepted ? withAccepted : withoutAccepted)(form, question, answer)
    const changed = (isAccepted ? versions : first === -1 ? [] : versions.slice(first))
      .map((version) => ({ ...version, next: change(version.form) }))
      .filter(({ form, next }) => next !== form)
    if (changed.length === 0) return 0
    await connection.query(
      `update form_versions set definition = next.form, original = nullif(coalesce(original, definition), next.form)
      from unnest($2::integer[], $3::jsonb[]) as next (version, form) where form_id = $1 and number = next.version`,
      [formId, changed.map(({ number }) => number), changed.map(({ next }) => asJson(next))],
    )
    const before = drafts[0]!.draft
    const form = change(before)
    if (form !== before) await replaceDraft(connection, formId, { before, form, personId })
    return countChanged(connection, formId, question, changed)
  })

  function gistIn({ pages }: Form): string {
    const asked = questionsOf(pages).find(({ id }) => id === question)
    return asked ? gistOf(asked, answer) : answer
  }
}

/** How many answers have other points. The ones to which a person has given them still have the same ones. */
async function countChanged(
  connection: Connection,
  formId: string,
  question: string,
  changed: (Version & { next: Form })[],
): Promise<number> {
  const { rows } = await connection.query<{ version: number; answers: Record<string, Answer> }>(
    `select version, answers from submissions where form_id = $1 and version = any($2) and answers ? $3
      and not exists (select from marks where submission_id = submissions.id and question = $3 and points is not null)`,
    [formId, changed.map(({ number }) => number), question],
  )
  const forms = new Map(changed.map(({ number, form, next }) => [number, [form, next]]))
  return rows.filter(({ version, answers }) => {
    const [before, now] = forms
      .get(version)!
      .map((form) => scoreOf(form, answers).questions.find(({ id }) => id === question)?.points)
    return before !== now
  }).length
}
