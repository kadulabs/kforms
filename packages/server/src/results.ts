import type { QuestionResults, Results, WrittenAnswers } from '@kforms/api'
import { type Answers, type Gathered, gatherAnswers, summaryOf, writtenIn } from '@kforms/core'
import type { Database } from './database.ts'
import { readVersions } from './received.ts'

interface Answered {
  number: string
  submittedAt: Date
  startedAt: Date | null
  version: number
  answers: Answers
}

/** From the last one to the first one. Without the ones that are later than `until`. */
export async function readAnswers(database: Database, formId: string, until?: Date) {
  const { rows } = await database.query<Answered>(
    `select number, submitted_at as "submittedAt", started_at as "startedAt", version, answers from submissions
    where form_id = $1 and submitted_at <= coalesce($2::timestamptz, 'infinity') order by submitted_at desc, id desc`,
    [formId, until],
  )
  // Later, so that no submission has a version that is not here.
  const versions = await readVersions(database, formId)
  return { submissions: rows, versions, gathered: gatherAnswers(versions, rows) }
}

/** How many of what people have written are seen beside the rest. */
const mostWritten = 5

/** What all the submissions of a form say together. */
export async function readResults(database: Database, formId: string): Promise<Results> {
  const { submissions, versions, gathered } = await readAnswers(database, formId)
  const [form] = versions.values()
  const [last, first] = [submissions[0], submissions.at(-1)]
  const usualSeconds = usualTime(submissions)
  return {
    total: submissions.length,
    ...(first && { first: first.submittedAt.toISOString() }),
    ...(last && { last: last.submittedAt.toISOString() }),
    ...(usualSeconds !== undefined && { usualSeconds }),
    ...(form && { form }),
    questions: gathered.map(resultsOf),
  }
}

/** The one in the middle: who leaves it until the next day does not change it. Of only one, it is not what people usually take. */
function usualTime(submissions: Answered[]): number | undefined {
  const times = submissions
    .flatMap(({ startedAt, submittedAt }) =>
      startedAt ? [(submittedAt.getTime() - startedAt.getTime()) / 1000] : [],
    )
    .toSorted((a, b) => a - b)
  return times.length > 1 ? times[Math.floor((times.length - 1) / 2)] : undefined
}

function resultsOf(gathered: Gathered<Answered>): QuestionResults {
  const { question, isGone, given } = gathered
  const summary = summaryOf(gathered)
  const written = writtenIn(gathered)
  return {
    id: question.id,
    label: question.label,
    ...(isGone && { isGone }),
    answered: given.length,
    ...(summary && { summary }),
    ...(written.length > 0 && {
      written: {
        total: written.length,
        latest: written.slice(0, mostWritten).map(toWritten),
      },
    }),
  }
}

const toWritten = ({ text, from }: { text: string; from: Answered }) => ({
  number: from.number,
  submittedAt: from.submittedAt.toISOString(),
  text,
})

const pageSize = 50

/** All that people have written in a question. Nothing if there is no question with that identifier. */
export async function readWritten(
  database: Database,
  { formId, question, page: asked }: { formId: string; question: string; page: number },
): Promise<WrittenAnswers | undefined> {
  // If it is there several times, it has been answered in several ways.
  const all = (await readAnswers(database, formId)).gathered.filter((each) => each.question.id === question)
  if (all.length === 0) return undefined
  const written = all.flatMap(writtenIn)
  const page = Math.min(asked, Math.max(1, Math.ceil(written.length / pageSize)))
  return {
    label: all[0]!.question.label,
    answers: written.slice((page - 1) * pageSize, page * pageSize).map(toWritten),
    total: written.length,
    page,
    pageSize,
  }
}
