import type { Regraded } from '@kaduforms/api'
import { type Form, keyChangesOf, regraded, rounded, type Score, scoreOf } from '@kaduforms/core'
import type { Connection } from './database.ts'
import { asJson } from './editing.ts'
import { pointsIn } from './marks.ts'
import { type Received, readTable } from './received.ts'
import { tellChange } from './release.ts'

interface Again {
  submission: Received
  before: Score
  after: Score
}

/** What would be corrected again with what is right in another form, that is not published yet. */
interface Regrading {
  /** The versions with another right answer. */
  versions: { number: number; form: Form }[]
  questions: string[]
  /** All that has been answered to them. */
  all: Again[]
  /** Nobody knows anything of its score until it is published. */
  isToldLater: boolean
}

async function findRegrading(
  connection: Connection,
  formId: string,
  { before, after }: { before: Form; after: Form },
): Promise<Regrading> {
  const questions = keyChangesOf(before, after).map((change) => change.after.id)
  if (questions.length === 0) return { versions: [], questions, all: [], isToldLater: false }
  const table = await readTable(connection, formId)
  const changed = new Map(
    [...table.versions]
      .map(([number, form]) => [number, regraded(form, after, questions)] as const)
      .filter(([number, form]) => form !== table.versions.get(number)),
  )
  return {
    versions: [...changed].map(([number, form]) => ({ number, form })),
    questions,
    isToldLater: table.isToldLater,
    all: table.submissions.flatMap((submission) => {
      const [form, next] = [table.versions.get(submission.version)!, changed.get(submission.version)]
      if (!next) return []
      const score = (one: Form) => scoreOf(one, submission.answers, pointsIn(submission.marks))
      return [{ submission, before: score(form), after: score(next) }]
    }),
  }
}

const waitingIn = ({ pending }: Score) => pending?.questions ?? 0
const isSettled = ({ before, after }: Again) => waitingIn(after) < waitingIn(before)
const isOther = (each: Again) => isSettled(each) || each.before.points !== each.after.points
/** Who has sent it was told that its score was published, or saw all of it as soon as it was sent. */
const isWhole = ({ submission }: Again) => submission.release === 'released'

/** How many points more, or less. */
const byOf = ({ before, after }: Again) => rounded(after.points - before.points)

/** How many change, and how much, if all of them change the same. */
function moved(some: Again[]): Regraded['up'] {
  const [by, ...others] = new Set(some.map((each) => Math.abs(byOf(each))))
  return { total: some.length, ...(by !== undefined && others.length === 0 && { by }) }
}

function summaryOf({ all, questions, isToldLater }: Regrading): Regraded {
  const changed = all.filter(isOther)
  const whole = changed.filter((each) => !isSettled(each))
  return {
    total: all.length,
    up: moved(whole.filter((each) => byOf(each) > 0)),
    down: moved(whole.filter((each) => byOf(each) < 0)),
    settled: changed.length - whole.length,
    byHand: all.filter(({ submission: { marks } }) => questions.some((id) => marks[id]?.points !== undefined))
      .length,
    known: changed.filter((each) => isWhole(each) || (each.submission.release && !isToldLater)).length,
    tellable: changed.filter((each) => isWhole(each) && each.submission.email).length,
  }
}

/** What would happen, without doing it. */
export const previewRegrading = async (
  connection: Connection,
  formId: string,
  change: { before: Form; after: Form },
): Promise<Regraded> => summaryOf(await findRegrading(connection, formId, change))

/** What has been answered is corrected again with what is going to be published, except where a person has given its points. */
export async function regrade(
  connection: Connection,
  formId: string,
  change: { before: Form; after: Form },
  { isTold, personId }: { isTold: boolean; personId: string },
): Promise<Regraded & { told: number }> {
  const found = await findRegrading(connection, formId, change)
  const { versions, all } = found
  await connection.query(
    `update form_versions set definition = next.form, original = nullif(coalesce(original, definition), next.form)
    from unnest($2::integer[], $3::jsonb[]) as next (version, form) where form_id = $1 and number = next.version`,
    [formId, versions.map(({ number }) => number), versions.map(({ form }) => asJson(form))],
  )
  const toTell = isTold ? all.filter((each) => isOther(each) && isWhole(each)) : []
  const told = await tellChange(connection, formId, {
    toTell: toTell.flatMap(({ submission: { number, email } }) => (email ? [{ number, email }] : [])),
    by: personId,
  })
  return { ...summaryOf(found), told }
}
