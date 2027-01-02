import type { AnsweredForm, OwnScore, OwnState } from '@kaduforms/api'
import {
  answerLines,
  type Answers,
  asOffered,
  type Form,
  questionsOf,
  type RequestState,
  type Score,
  toldOf,
  translated,
} from '@kaduforms/core'
import { isAllowed } from './allowlist.ts'
import { type Amendment, amendmentsOf } from './amendments.ts'
import { type Changes, changes } from './changes.ts'
import { canWrite, type ConversationMessage, messagesOf, ownMessages } from './conversation.ts'
import type { Database } from './database.ts'
import { state as stateOfForm } from './forms.ts'
import { ofThis } from './kept-apart.ts'
import { hasLetters, lettersToRead } from './letters.ts'
import { marksOf } from './marks.ts'
import { afterIt, beforeIt, offerNext } from './next-forms.ts'
import { type Corrected, knownOf } from './release.ts'
import {
  isRequest,
  stateAmong,
  type StateChange,
  stateChangesOf,
  statesIn,
  statesSaid,
  type StatesSaid,
} from './requests.ts'
import { canWithdraw } from './withdrawals.ts'

export interface Own {
  number: string
  submittedAt: Date
  /** Its person has not sent it: who manages the form has written it. */
  isReceived: true | null
  changes: Changes
  /** Until when, if it can be changed and it is known. */
  closesAt: Date | null
}
interface OwnWithTitle extends Own {
  /** The one that the form had, in the language in which it was answered if it had been translated. */
  title: string
  /** The one of the title. */
  language: string
  scoreState?: OwnScore
  state?: OwnState
}
export interface OwnWithAnswers extends Own {
  changedAt: Date | null
  /** With what can be known of the right answers. */
  form: Form
  score?: Score
  scoreState?: OwnScore
  /** What a person has said of it, and of each answer. */
  comment?: string
  comments?: Record<string, string>
  /** If it is a request. */
  state?: OwnState
  stateChanges?: NonNullable<AnsweredForm['stateChanges']>
  /** What who reviews it has corrected, as it is read. */
  amendments?: NonNullable<AnsweredForm['amendments']>
  /** If it waits for it to be corrected. */
  correction?: NonNullable<AnsweredForm['correction']>
  /** Its person can say that it no longer wants it. */
  canWithdraw?: boolean
  /** What who reviews it and its person have written to each other. */
  messages?: NonNullable<AnsweredForm['messages']>
  /** Its person can write something to who reviews it. */
  canWrite?: boolean
  /** If its person can send another one, that begins with the same answers. */
  again?: AnsweredForm['again'] | null
  /** What the form writes with it, if it can already be read. */
  letters?: NonNullable<AnsweredForm['letters']>
  /** The forms that can be answered now after it. */
  next?: NonNullable<AnsweredForm['next']>
  /** The one after which it was sent, and the ones that were sent after it. */
  follows?: AnsweredForm['follows'] | null
  followedBy?: AnsweredForm['followedBy'] | null
  /** What the unit has filled in for its person, as it is read. */
  told?: NonNullable<AnsweredForm['told']>
  answers: Answers
  /** The one in which it was answered, if it had several. */
  language: string | null
}

const own = `submissions.number, submitted_at as "submittedAt", nullif(delivered_to is not null, false) as "isReceived", ${changes} as changes, closes_at as "closesAt"`
/** In which state it is, if it is a request now. */
const ownState = `${statesSaid} as said, submissions.state as "stateKind", own_state as "ownState", correct_until as "correctUntil"`
interface InState {
  said: StatesSaid
  stateKind: string | null
  ownState: string | null
  /** Until when it can be corrected, if it has been asked. */
  correctUntil: Date | null
}
/**
 * With a time limit, or if something is right or wrong, each one begins blank. What is anonymous is of nobody, and it is not
 * known whether its person can send another one.
 */
const again = `case when ${stateOfForm} = 'open' and trashed_at is null and time_limit is null
  and not coalesce((definition -> 'quiz')::boolean, false) and person_id is not null
  and not (needs_account and is_once and exists (select from respondents where respondents.form_id = forms.id and user_id = person_id))
  and not (needs_account and is_limited and not ${isAllowed('forms.id', 'person_id')})
  then jsonb_strip_nulls(jsonb_build_object('slug', slug, 'personId', case when needs_account then person_id end)) end`
const inForm = `from submissions join forms on forms.id = form_id
  join form_versions on form_versions.form_id = forms.id and form_versions.number = version`

const translatedTitle = `definition #>> array['translations', submissions.language, 'texts', 'title', 'text']`

/** What is needed to know its score. */
const corrected = `answers, told, is_told_later as "isToldLater", is_released as "isReleased", submissions.comment, coalesce(${ofThis(marksOf)}, '{}') as marks`
type Scored = Omit<OwnWithAnswers, 'comment'> & Corrected
/** The last version of its form, if the unit fills in something there, or something is written with it. In a query that has the form. */
const latestToTell = `(select latest.definition from form_versions as latest
  where latest.form_id = forms.id and latest.number = published_version and latest.definition ?| array['team', 'letters'])`
type Row = Omit<Scored, 'messages'> &
  InState & {
    key: string
    messages: ConversationMessage[] | null
    done: StateChange[] | null
    amended: Amendment[] | null
    latest: Form | null
    teamAnswers: Answers | null
  }
const one = `select ${own}, key, ${beforeIt} as follows, ${afterIt} as "followedBy", submissions.form_id as "formId", version, changed_at as "changedAt", definition as form, submissions.language, ${ownState}, ${canWithdraw} as "canWithdraw", ${canWrite} as "canWrite", ${ofThis(messagesOf)} as messages, ${again} as again, ${latestToTell} as latest, team_answers as "teamAnswers", ${ofThis(stateChangesOf)} as done, ${ofThis(amendmentsOf)} as amended, ${corrected} ${inForm}`

/** What somebody has sent with its name, from the last one to the first one. */
export async function listOwn(database: Database, personId: string): Promise<OwnWithTitle[]> {
  const { rows } = await database.query<
    OwnWithTitle & InState & { quiz: Corrected | null; answeredIn: string | null }
  >(
    `select ${own}, ${ownState}, submissions.language as "answeredIn", coalesce(${translatedTitle}, definition ->> 'title') as title,
      case when ${translatedTitle} is null then definition ->> 'language' else submissions.language end as language,
      case when told <> 'nothing' and (definition -> 'quiz')::boolean then
        (select to_jsonb(quiz) from (select definition as form, ${corrected}) as quiz) end as quiz
      ${inForm} where person_id = $1 order by submitted_at desc, submissions.id desc`,
    [personId],
  )
  return rows.map(({ quiz, answeredIn, said, stateKind, ownState: id, correctUntil, ...found }) => {
    const known = quiz && knownOf(quiz)
    const state = withTerm(stateAmong(statesIn(said, answeredIn), stateKind, id), correctUntil)
    return { ...found, ...(known && { scoreState: known.scoreState }), ...(state && { state }) }
  })
}

/** All of them with what was answered, from the last one to the first one, and of which form each one is. */
export async function readOwn(
  database: Database,
  personId: string,
): Promise<(OwnWithAnswers & { formId: string; version: number })[]> {
  const { rows } = await database.query<Row & { formId: string; version: number }>(
    `${one} where person_id = $1 order by submitted_at desc, submissions.id desc`,
    [personId],
  )
  return rows.map(({ formId, version, ...row }) => ({ ...withState(row), formId, version }))
}

/** One of them. Nothing if there is no such number, or it is of another person. */
export async function findOwn(
  database: Database,
  personId: string,
  number: string,
): Promise<OwnWithAnswers | undefined> {
  const { rows } = await database.query<Row>(`${one} where person_id = $1 and submissions.number = $2`, [
    personId,
    number,
  ])
  return rows[0] && withNext(database, rows[0])
}

/** Also what can be done after it: it is only looked for when it is read. */
async function withNext(database: Database, row: Row): Promise<OwnWithAnswers> {
  const next = await offerNext(database, row.key)
  return { ...withState(row), ...(next.length > 0 && { next }) }
}

const withTerm = (state: RequestState | undefined, until: Date | null): OwnState | undefined =>
  state && { ...state, ...(until && { until: until.toISOString() }) }

/** Also the ones in which it was before, without who has put it there, nor what is not for its person. */
function withState({ latest, teamAnswers, amended, messages, key: _key, ...row }: Row): OwnWithAnswers {
  const found = withStates(row)
  const told = latest && teamAnswers ? toldIn(latest, row, teamAnswers, found.state?.id) : []
  const amendments = found.state && amended?.toReversed().map((amendment) => amendedIn(amendment, row))
  const letters = latest ? lettersToRead(latest, found.state?.id, row.language) : []
  return {
    ...found,
    ...(told.length > 0 && { told }),
    ...(letters.length > 0 && { letters }),
    ...(amendments && { amendments }),
    ...(found.state && messages && { messages: ownMessages(messages) }),
  }
}

/** Only as it is read: the question is not for its person, and can say what others are. */
const toldIn = (
  latest: Form,
  { form, answers, language }: Pick<Row, 'form' | 'answers' | 'language'>,
  filled: Answers,
  state: string | undefined,
) => {
  const reading = language ?? latest.language
  return toldOf(translated(latest, reading), { form, answers }, filled, state).map(
    ({ question, answer }) => ({
      label: question.label,
      lines: answerLines(question, answer, reading),
    }),
  )
}

/** In the order of the form, and not who has done it. */
function amendedIn({ at, reason, changed }: Amendment, { form, language }: Pick<Row, 'form' | 'language'>) {
  const reading = language ?? form.language
  const questions = questionsOf(translated(form, reading).pages)
  return {
    at,
    reason,
    changed: questions.flatMap((question) => {
      const { before, after } = changed[question.id] ?? {}
      if (before === undefined && after === undefined) return []
      return {
        label: question.label,
        ...(before !== undefined && { before: answerLines(question, before, reading) }),
        ...(after !== undefined && { after: answerLines(question, after, reading) }),
      }
    }),
  }
}

function withStates({
  said,
  stateKind,
  ownState: now,
  correctUntil,
  done,
  ...row
}: Omit<Row, 'latest' | 'teamAnswers' | 'amended' | 'messages' | 'key'>): OwnWithAnswers {
  const found = withScore(row)
  const states = statesIn(said, row.language)
  const state = withTerm(stateAmong(states, stateKind, now), correctUntil)
  if (!state) return found
  const later = (done ?? []).map(
    ({ state: kind, own: id, at, message, isTold, asked, corrected: changed }) => ({
      ...stateAmong(states, kind, id)!,
      at,
      ...(message && isTold && { message }),
      ...(asked && { asked }),
      ...((changed || kind === 'withdrawn') && { isYours: true }),
    }),
  )
  const arrived = { ...stateAmong(states)!, at: row.submittedAt.toISOString() }
  return {
    ...found,
    state,
    stateChanges: [arrived, ...later].toReversed(),
    ...(correctUntil && { correction: correctionIn(done?.at(-1), correctUntil) }),
  }
}

const correctionIn = (last: StateChange | undefined, until: Date) => ({
  asked: last?.asked ?? {},
  ...(last?.message && { message: last.message }),
  until: until.toISOString(),
  isOver: until <= new Date(),
})

function withScore({
  form,
  told,
  isToldLater,
  isReleased,
  marks,
  comment,
  ...found
}: Scored): OwnWithAnswers {
  const { answers } = found
  const known = knownOf({ form, answers, told, isToldLater, isReleased, marks, comment })
  const { result, ...said } = known ?? {}
  return { ...found, ...said, form: result?.form ?? asOffered(form), ...(result && { score: result.score }) }
}

/** The one of a link, if its score is published, if it is a request or if somebody has written it for who has the link. Not if nobody can open the form now. */
export async function findByCode(database: Database, code: string): Promise<OwnWithAnswers | undefined> {
  const { rows } = await database.query<Row>(
    `${one} where reply_code = $1 and (${isRequest} or delivered_to is not null or ${hasLetters()} or is_released and told <> 'nothing') and trashed_at is null and stopped_at is null`,
    [code],
  )
  return rows[0] && withNext(database, rows[0])
}

/** What somebody has been given with a form, from the last one to the first one. */
export async function listReceived(
  database: Database,
  personId: string,
  formId: string,
): Promise<Pick<Own, 'number' | 'submittedAt'>[]> {
  const { rows } = await database.query<Pick<Own, 'number' | 'submittedAt'>>(
    `select number, submitted_at as "submittedAt" from submissions
    where person_id = $1 and form_id = $2 and delivered_to is not null order by submitted_at desc, id desc`,
    [personId, formId],
  )
  return rows
}

/** The last one that somebody has sent to a form. Nothing if it was anonymous. */
export async function lastOwn(
  database: Database,
  personId: string,
  formId: string,
): Promise<Own | undefined> {
  const { rows } = await database.query<Own>(
    `select ${own} ${inForm} where person_id = $1 and submissions.form_id = $2 order by submitted_at desc limit 1`,
    [personId, formId],
  )
  return rows[0]
}
