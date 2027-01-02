import type { About, SummaryChart, SummaryLayout } from '@kaduforms/api'
import { type Form, isCompared, makesGroups, questionsOf, scoredIn } from '@kaduforms/core'
import type { Database } from './database.ts'

// What somebody has chosen to see first in the summary of a form, and in which order.

/** For everybody that sees it. Without any part, all the questions are seen again. */
export async function keepLayout(
  database: Database,
  formId: string,
  { parts }: SummaryLayout,
): Promise<void> {
  const layout = parts.length > 0 ? JSON.stringify({ parts }) : null
  await database.query('update forms set summary_layout = $2 where id = $1', [formId, layout])
}

/** Without what is no longer in the form, or cannot be told as it is now. Nothing if there is nothing left. */
export async function readLayout(
  database: Database,
  formId: string,
  form: Form,
): Promise<SummaryLayout | undefined> {
  const { rows } = await database.query<{ layout: SummaryLayout | null }>(
    'select summary_layout as layout from forms where id = $1',
    [formId],
  )
  const parts = rows[0]?.layout?.parts
    .map(({ title, charts }) => ({ title, charts: charts.flatMap(chartIn(form)) }))
    .filter(({ charts }) => charts.length > 0)
  return parts && parts.length > 0 ? { parts } : undefined
}

function chartIn(form: Form): (chart: SummaryChart) => SummaryChart[] {
  const questions = questionsOf(form.pages)
  const isScored = scoredIn(form).length > 0
  const there: Record<About, boolean> = {
    arrivals: true,
    states: form.request === true,
    time: form.request === true,
    scores: isScored,
    hits: isScored,
  }
  const makesThem = (by: string) => questions.some((question) => question.id === by && makesGroups(question))
  return ({ question: id, about, by }) => {
    const question = questions.find((each) => each.id === id)
    if (!question && !(about && there[about])) return []
    const canCompare = question ? isCompared(question) : about !== 'arrivals' && about !== 'hits'
    const isGood = by !== undefined && by !== id && canCompare && makesThem(by)
    return [{ ...(question ? { question: question.id } : { about: about! }), ...(isGood && { by }) }]
  }
}
