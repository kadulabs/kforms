import type { QuestionResults, QuizResults, Results, SummaryChart, WrittenAnswers } from '@kaduforms/api'
import {
  type Answers,
  type Compared,
  compareGroups,
  compareNumbers,
  countHits,
  type Form,
  type Gathered,
  gatherAnswers,
  type Group,
  groupsBy,
  makesGroups,
  measureScores,
  missesOf,
  type Only,
  saidIn,
  scoredIn,
  scoreOf,
  summarizeScores,
  summaryOf,
  writtenIn,
} from '@kaduforms/core'
import type { Database } from './database.ts'
import { ofAll } from './kept-apart.ts'
import { type Mark, marksOf, pointsIn } from './marks.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import { findPlacesLeft } from './places.ts'
import { readProgress } from './progress.ts'
import { readVersions } from './received.ts'
import { readLayout } from './summary-layout.ts'

interface Answered {
  number: string
  submittedAt: Date
  startedAt: Date | null
  version: number
  answers: Answers
  /** What people have said of them, if somebody has. */
  marks: Record<string, Mark> | null
  isInPeriod: boolean
}

/** Which ones are looked at. Both days are in, and they are the ones of `timeZone`. */
export interface Filter {
  from?: string | undefined
  to?: string | undefined
  only?: Only[] | undefined
  timeZone: string
}

/** From the last one to the first one. Without the ones that are later than `until`, or only the ones of some parts. */
export async function readAnswers(
  database: Database,
  formId: string,
  { until, parts, filter }: { until?: Date; parts?: Parts; filter?: Filter } = {},
) {
  const { rows } = await database.query<Answered>(
    `select number, submitted_at as "submittedAt", started_at as "startedAt", version, answers, marks,
      submitted_at >= coalesce($4::date::timestamp at time zone $6, '-infinity')
        and submitted_at < coalesce(($5::date + 1)::timestamp at time zone $6, 'infinity') as "isInPeriod"
    from submissions ${ofAll({ marks: marksOf })}
    where form_id = $1 and submitted_at <= coalesce($2::timestamptz, 'infinity') and ${isSeenWith('$3')}
    order by submitted_at desc, id desc`,
    [formId, until, toParameter(parts), filter?.from, filter?.to, filter?.timeZone ?? 'UTC'],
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
  { parts, filter, by }: { parts: Parts | undefined; filter: Filter; by?: string | undefined },
): Promise<Results> {
  const all = await readAnswers(database, formId, { parts, filter })
  const { submissions, gathered, numbers } = lookAt(all, filter)
  const groups = groupsIn(all, by)
  const { versions } = all
  const [form] = versions.values()
  const [last, first] = [submissions[0], submissions.at(-1)]
  const usualSeconds = usualTime(submissions)
  const scored = scoresIn(versions, submissions)
  const quiz = quizResultsOf(versions, scored, groups)
  // They are the ones of everybody: who only sees some of the submissions would know how many others there are.
  const left = parts ? undefined : await findPlacesLeft(database, formId)
  const progress = await readProgress(database, formId, { parts, filter, numbers })
  const layout = form && (await readLayout(database, formId, form))
  const known = new Map([[by, groups]])
  const groupsOf = (own: string) => {
    if (!known.has(own)) known.set(own, groupsIn(all, own))
    return known.get(own)
  }
  /** What each group says, in a chart of the ones that somebody has chosen. */
  const comparedIn = ({ question, about, by: own }: SummaryChart): Compared | undefined => {
    const ownGroups = own === undefined ? undefined : groupsOf(own)
    if (!ownGroups) return undefined
    if (about === 'scores') return compareScores(scored, ownGroups)
    if (about) return progress?.compare?.(ownGroups)[about === 'states' ? 'states' : 'time']
    const given = gathered.find((each) => !each.isGone && each.question.id === question)
    return given && compareGroups(given, ownGroups)
  }
  return {
    total: submissions.length,
    ...(isFiltering(filter) && { all: all.submissions.length }),
    ...(first && { first: first.submittedAt.toISOString() }),
    ...(last && { last: last.submittedAt.toISOString() }),
    ...(usualSeconds !== undefined && { usualSeconds }),
    ...(form && { form }),
    ...(groups && by !== undefined && { by }),
    ...(layout && {
      layout: {
        parts: layout.parts.map(({ title, charts }) => ({
          title,
          charts: charts.map((chart) => {
            const compared = comparedIn(chart)
            return { ...chart, ...(compared && { compared }) }
          }),
        })),
      },
    }),
    ...(quiz && { quiz }),
    ...(progress && { progress: progress.of(groups) }),
    questions: gathered.map((each) => {
      const isOnce = 'expected' in each.question && each.question.expected === 'once'
      // Of what is only awaited once it is enough with who has chosen it.
      const places = each.isGone || isOnce ? undefined : left?.[each.question.id]
      const isItself = !each.isGone && each.question.id === by
      const compared = groups && !isItself ? compareGroups(each, groups) : undefined
      return { ...resultsOf(each), ...(compared && { compared }), ...(places && { left: places }) }
    }),
  }
}

/** Of all the submissions, also the ones that are not looked at: each chart takes from them the ones that it has. */
function groupsIn(
  { submissions, gathered }: Awaited<ReturnType<typeof readAnswers>>,
  by: string | undefined,
): Group<Answered>[] | undefined {
  const making = gathered.find(({ question, isGone }) => question.id === by && !isGone)
  return making && makesGroups(making.question) ? groupsBy(making, submissions) : undefined
}

const isFiltering = ({ from, to, only = [] }: Filter) => Boolean(from || to || only.length > 0)

/**
 * Of all the ones of a form, the ones that are looked at. What is asked of a question does not count for that question: what is
 * chosen in it is compared with the rest of its answers, and another one can be chosen too.
 */
function lookAt(
  { submissions, versions, gathered }: Awaited<ReturnType<typeof readAnswers>>,
  filter: Filter,
) {
  if (!isFiltering(filter)) return { submissions, gathered }
  const only = filter.only ?? []
  const missesIn = missesOf(versions, only)
  const misses = new Map(submissions.map((each) => [each, missesIn(each)]))
  const gatherBut = (question?: string) => {
    const seen = submissions.filter(
      (each) => each.isInPeriod && misses.get(each)!.every((missed) => missed === question),
    )
    return { seen, gathered: gatherAnswers(versions, seen) }
  }
  const { seen, gathered: some } = gatherBut()
  const asked = new Map(
    only.map(({ question }) => [
      question,
      gatherBut(question).gathered.find((each) => each.question.id === question && !each.isGone),
    ]),
  )
  return {
    submissions: seen,
    gathered: some.map((each) => (!each.isGone && asked.get(each.question.id)) || each),
    /** The ones of any day that say what is asked for. */
    ...(only.length > 0 && {
      numbers: new Set(
        submissions.filter((each) => misses.get(each)!.length === 0).map(({ number }) => number),
      ),
    }),
  }
}

/** The score of each submission that is of a questionnaire. */
export function scoresIn(versions: Map<number, Form>, submissions: Answered[]) {
  // Of a form without points there is nothing to calculate, and this is asked every few seconds.
  if (![...versions.values()].some((form) => scoredIn(form).length > 0)) return []
  return submissions
    .map((from) => {
      const { version, answers, marks } = from
      return { from, ...scoreOf(versions.get(version)!, answers, pointsIn(marks ?? {})) }
    })
    .filter(({ questions }) => questions.length > 0)
}
type Scored = ReturnType<typeof scoresIn>

/** The average one of each group, only with the ones that are complete. */
const compareScores = (all: Scored, groups: Group<Answered>[]) =>
  compareNumbers(
    measureScores(all).complete.map(({ score: { from }, value }) => ({ from, value })),
    groups,
  )

/** Nothing if none of the answers is of a questionnaire. */
export function quizResultsOf(
  versions: Map<number, Form>,
  all: Scored,
  groups?: Group<Answered>[],
): QuizResults | undefined {
  if (all.length === 0) return undefined
  const scores = summarizeScores(all)
  const pending = all.filter((score) => score.pending).length
  const compared = groups && scores && compareScores(all, groups)
  return {
    ...(scores && { scores }),
    ...(compared && { compared }),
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
  {
    formId,
    question,
    page: asked,
    parts,
    filter,
  }: { formId: string; question: string; page: number; parts?: Parts; filter: Filter },
): Promise<WrittenAnswers | undefined> {
  const { gathered } = lookAt(await readAnswers(database, formId, { parts, filter }), filter)
  // If it is there several times, it has been answered in several ways.
  const all = gathered.filter((each) => each.question.id === question)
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
