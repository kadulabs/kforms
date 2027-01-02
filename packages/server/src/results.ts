import type { QuestionResults, QuizResults, Results, WrittenAnswers } from '@kaduforms/api'
import {
  type Answers,
  countHits,
  type Form,
  type Gathered,
  gatherAnswers,
  saidIn,
  scoredIn,
  scoreOf,
  summarizeScores,
  summaryOf,
  writtenIn,
} from '@kaduforms/core'
import type { Database } from './database.ts'
import { type Mark, marksOf, pointsIn } from './marks.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import { findPlacesLeft } from './places.ts'
import { readProgress } from './progress.ts'
import { readVersions } from './received.ts'

interface Answered {
  number: string
  submittedAt: Date
  startedAt: Date | null
  version: number
  answers: Answers
  /** What people have said of them, if somebody has. */
  marks: Record<string, Mark> | null
}

/** From the last one to the first one. Without the ones that are later than `until`, or only the ones of some parts. */
export async function readAnswers(
  database: Database,
  formId: string,
  { until, parts }: { until?: Date; parts?: Parts } = {},
) {
  const { rows } = await database.query<Answered>(
    `select number, submitted_at as "submittedAt", started_at as "startedAt", version, answers, ${marksOf} as marks
    from submissions
    where form_id = $1 and submitted_at <= coalesce($2::timestamptz, 'infinity') and ${isSeenWith('$3')}
    order by submitted_at desc, id desc`,
    [formId, until, toParameter(parts)],
  )
  // Later, so that no submission has a version that is not here.
  const versions = await readVersions(database, formId)
  return { submissions: rows, versions, gathered: gatherAnswers(versions, rows) }
}

/** How many of what people have written are seen beside the rest. */
const mostWritten = 5

/** What all the submissions of a form say together. */
export async function readResults(
  database: Database,
  formId: string,
  { parts, timeZone }: { parts: Parts | undefined; timeZone: string },
): Promise<Results> {
  const { submissions, versions, gathered } = await readAnswers(database, formId, { parts })
  const [form] = versions.values()
  const [last, first] = [submissions[0], submissions.at(-1)]
  const usualSeconds = usualTime(submissions)
  const quiz = quizResultsOf(versions, submissions)
  const left = await findPlacesLeft(database, formId)
  const progress = await readProgress(database, formId, { parts, timeZone })
  return {
    total: submissions.length,
    ...(first && { first: first.submittedAt.toISOString() }),
    ...(last && { last: last.submittedAt.toISOString() }),
    ...(usualSeconds !== undefined && { usualSeconds }),
    ...(form && { form }),
    ...(quiz && { quiz }),
    ...(progress && { progress }),
    questions: gathered.map((each) => {
      const isOnce = 'expected' in each.question && each.question.expected === 'once'
      // Of what is only awaited once it is enough with who has chosen it.
      const places = each.isGone || isOnce ? undefined : left?.[each.question.id]
      return { ...resultsOf(each), ...(places && { left: places }) }
    }),
  }
}

/** Nothing if none of the answers is of a questionnaire. */
export function quizResultsOf(versions: Map<number, Form>, submissions: Answered[]): QuizResults | undefined {
  // Of a form without points there is nothing to calculate, and this is asked every few seconds.
  if (![...versions.values()].some((form) => scoredIn(form).length > 0)) return undefined
  const all = submissions
    .map(({ version, answers, marks }) => scoreOf(versions.get(version)!, answers, pointsIn(marks ?? {})))
    .filter(({ questions }) => questions.length > 0)
  if (all.length === 0) return undefined
  const scores = summarizeScores(all)
  const pending = all.filter((score) => score.pending).length
  return {
    ...(scores && { scores }),
    complete: all.length - pending,
    pending,
    hits: countHits([...versions.values()], all),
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
  const said = saidIn(gathered)
  return {
    id: question.id,
    label: question.label,
    ...(isGone && { isGone }),
    answered: given.length,
    ...(summary && { summary }),
    ...(said && { said }),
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
  { formId, question, page: asked, parts }: { formId: string; question: string; page: number; parts?: Parts },
): Promise<WrittenAnswers | undefined> {
  // If it is there several times, it has been answered in several ways.
  const all = (await readAnswers(database, formId, { parts })).gathered.filter(
    (each) => each.question.id === question,
  )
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
