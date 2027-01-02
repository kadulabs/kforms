import type { DoubtsOfPart, HelpOpinion } from '@kaduforms/api'
import { type Form, helpPlaces, partsIn, readText } from '@kaduforms/core'
import { mayAnswer } from './allowlist.ts'
import type { Database } from './database.ts'
import type { FormVersion } from './forms.ts'
import { notTakenBy, type Refused } from './taking-doubts.ts'

// Whether the help of a form is enough for who reads it. Only how many times it is and how many it is not: who answers a form can
// say it without thinking of who will know it.

/** What the closed help of a part says. */
const textIn = (form: Form, id: string): string | undefined => {
  const part = partsIn(form).find((each) => each.id === id)
  return part && readText(form, helpPlaces(part).moreHelp)?.text
}

/** One more time. It returns why it has not been counted, if it has not. */
export async function sayOfHelp(
  database: Database,
  found: FormVersion,
  { version, part, isSolved }: HelpOpinion,
  personId: string | undefined,
): Promise<Refused | undefined> {
  const { formId, form, needsAccount } = found
  const reason = notTakenBy(found)
  if (reason) return reason
  if (needsAccount && !personId) return 'not_signed_in'
  if (needsAccount && !(await mayAnswer(database, formId, personId!))) return 'not_allowed'
  if (!textIn(form, part)) return 'invalid_request'
  await database.query(
    `insert into help_opinions as said (form_id, version, part, solved, unsolved)
    values ($1, $2, $3, $4::integer, 1 - $4::integer)
    on conflict (form_id, version, part) do update
      set solved = said.solved + excluded.solved, unsolved = said.unsolved + excluded.unsolved`,
    [formId, version, part, isSolved ? 1 : 0],
  )
  return undefined
}

interface Versions {
  /** At least the ones of which something has been said. */
  versions: { version: number; form: Form }[]
  last: Form
}

/** What has been said of the help that each part has now. What it said before, with another text, is not of this one. */
export async function readOpinions(
  database: Database,
  formId: string,
  { versions, last }: Versions,
): Promise<Record<string, NonNullable<DoubtsOfPart['opinions']>>> {
  const { rows } = await database.query<{ version: number; part: string; solved: number; unsolved: number }>(
    'select version, part, solved, unsolved from help_opinions where form_id = $1',
    [formId],
  )
  const forms = new Map(versions.map(({ version, form }) => [version, form]))
  const ofNow = rows.filter(({ version, part }) => {
    const said = textIn(last, part)
    return said && said === textIn(forms.get(version)!, part)
  })
  const sum = (some: typeof rows, name: 'solved' | 'unsolved') =>
    some.reduce((total, row) => total + row[name], 0)
  return Object.fromEntries(
    [...Map.groupBy(ofNow, ({ part }) => part)].map(([part, some]) => [
      part,
      { solved: sum(some, 'solved'), unsolved: sum(some, 'unsolved') },
    ]),
  )
}
