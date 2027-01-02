import {
  byChange,
  byDate,
  byLanguage,
  byNumber,
  byPersonEmail,
  byPersonName,
  byScore,
  byState,
  type DeliveryNotice,
  type Release,
  type SubmissionQuery,
} from '@kaduforms/api'
import {
  type Answer,
  type Answers,
  cellsOf,
  type Column,
  columnsOf,
  correctorOf,
  emailIn,
  everyFilled,
  type Filled,
  type Form,
  isCorrectedAlone,
  languageName,
  type Question,
  questionsOf,
  type RequestState,
  scoredIn,
  type Score,
  scoreOf,
  type SentFile,
  everyStateOf,
  statesOf,
  teamQuestionsOf,
  type Verdict,
} from '@kaduforms/core'
import { type Amendment, amendmentsOf } from './amendments.ts'
import { type ConversationMessage, messagesOf } from './conversation.ts'
import type { Connection } from './database.ts'
import { ofAll } from './kept-apart.ts'
import { type Mark, marksOf, pointsIn } from './marks.ts'
import { releaseOf, type Telling } from './release.ts'
import { type Note, notesOf } from './notes.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import { stateAmong, type StateChange, stateChangesOf } from './requests.ts'
import { type TeamChange, teamChangesOf } from './team.ts'

/** Whether who had to be told by email that there is something for it has been. Nothing if nobody asked for it. */
const noticeOf = `case when notice_asked_at is not null then jsonb_strip_nulls(jsonb_build_object(
  'state', case when notice_failure is not null then 'failed' when notice_sent_at is not null then 'sent' else 'waiting' end,
  'sentAt', notice_sent_at, 'failure', notice_failure)) end`

export interface Received {
  number: string
  submittedAt: Date
  /** When its person began. Nothing if it is not known. */
  startedAt: Date | null
  /** The last time. Nothing if it never was. */
  changedAt: Date | null
  /** Something that has to be answered can be missing. */
  isTimeOver: boolean
  /** Who has sent it. Nothing if it is not known. */
  person?: { name: string; email: string }
  /** Whose it is, if who manages the form has written it. */
  deliveredTo?: string
  /** From where it was sent, if it arrived by email. Nobody has checked it. */
  sender?: { name?: string; email: string }
  /** If its person was going to be told by email that it is there. */
  notice?: DeliveryNotice
  /** The one in which it was answered. Nothing if the form only had one. */
  language?: string
  version: number
  answers: Answers
  /** What people read in each column. Blank, if it has no answer. */
  texts: string[]
  /** If it is of a questionnaire. */
  score?: Score
  /** The points that it had, if it has others because what is right was changed later. */
  before?: number
  /** Whether what there is in each column is right, by its identifier. Only of the questions with points. */
  verdicts: Record<string, Verdict>
  /** What people have said of its answers, by question. */
  marks: Record<string, Mark>
  /** What they have said of all of it. */
  comment: string | null
  /** Whether who has sent it knows its score. Nothing if it is never told, or if it has none. */
  release: Release | undefined
  /** It can be published, or hidden if it already is. */
  canChangeRelease: boolean
  /** In which one it is, if the form is a request now. */
  state?: RequestState
  /** Since it arrived, from the first one. */
  stateChanges: StateSince[]
  /** What who reviews it has corrected, from the first time. */
  amendments: Amendment[]
  /** Until when who has sent it can correct it, if it has been asked. */
  correctUntil: Date | null
  /** What who sees them has written down of it, from the first one. */
  notes: Note[]
  /** What who reviews it and its person have written to each other, from the first one. */
  messages: ConversationMessage[]
  /** Its person waits for somebody to answer what it has written. */
  isUnanswered: boolean
  /** What the unit has filled in, also of what is no longer asked. */
  team: Filled[]
  /** How many times it has been kept. */
  teamRevision: number
  /** From the first one. */
  teamChanges: TeamChange[]
  /** There is a link to read it without an account. */
  hasCode: boolean
  /** The number of the one after which it was sent, if there is one. */
  follows: string | null
  /** The one of its account, if it has been checked, or the one that it wrote if it answered without it. */
  email: string | undefined
}

/** With all that there is to know of the state. */
export type StateSince = Omit<StateChange, 'state' | 'own'> & { state: RequestState }

/** One of the questions, or of the ones that the unit fills in. */
export interface TableColumn extends Column {
  isOfTeam?: true
}

/** All that a form has received. */
export interface Table {
  /** The definition of each version, from the last one to the first one. */
  versions: Map<number, Form>
  /** Of all the versions of the form. */
  columns: TableColumn[]
  /** It is known when some of them began. */
  hasStarts: boolean
  hasChanges: boolean
  /** It is known who has sent some of them, or whose they are. */
  hasPeople: boolean
  hasLanguages: boolean
  /** Some questions are corrected by a person. */
  isByPerson: boolean
  /** Somebody publishes the scores, or some of them. */
  isReleasing: boolean
  /** Nobody knows anything of its score until it is published. */
  isToldLater: boolean
  /** The ones that the form has now, and the others in which there still is some of them. None if it is not a request now. */
  states: RequestState[]
  /** Nobody answers it now: who manages it writes them. */
  isDelivered: boolean
  /** From the last one to the first one. */
  submissions: Received[]
}

export interface Order {
  /** One of the eight that are always there, such as `byDate`, or the identifier of a column. */
  by: string
  isDescending: boolean
}

/** All of them, or only the ones of some parts. */
export async function readTable(connection: Connection, formId: string, parts?: Parts): Promise<Table> {
  const { rows } = await connection.query<
    Omit<
      Received,
      | 'texts'
      | 'person'
      | 'deliveredTo'
      | 'sender'
      | 'notice'
      | 'language'
      | 'marks'
      | 'score'
      | 'before'
      | 'verdicts'
      | 'release'
      | 'email'
      | 'state'
      | 'stateChanges'
      | 'amendments'
      | 'notes'
      | 'messages'
      | 'team'
      | 'teamChanges'
    > & {
      isReleased: boolean
      accountEmail: string | null
      person: Received['person'] | null
      deliveredTo: string | null
      sender: Received['sender'] | null
      notice: DeliveryNotice | null
      language: string | null
      marks: Received['marks'] | null
      stateKind: string | null
      ownState: string | null
      stateChanges: StateChange[] | null
      amendments: Amendment[] | null
      notes: Note[] | null
      messages: ConversationMessage[] | null
      teamAnswers: Answers | null
      teamChanges: TeamChange[] | null
    }
  >(
    `select number, submitted_at as "submittedAt", started_at as "startedAt", changed_at as "changedAt", is_time_over as "isTimeOver", version, answers, language,
      submissions.comment, marks, is_released as "isReleased",
      submissions.state as "stateKind", own_state as "ownState", correct_until as "correctUntil", reply_code is not null as "hasCode", (select before.number from submissions as before where before.id = submissions.after_id) as follows, "stateChanges", amendments, notes, messages, unanswered_since is not null as "isUnanswered",
      team_answers as "teamAnswers", team_revision as "teamRevision", "teamChanges",
      case when is_email_verified then email end as "accountEmail",
      case when person_id is not null then jsonb_build_object('name', name, 'email', email) end as person, delivered_to as "deliveredTo",
      case when emailed_from is not null then jsonb_strip_nulls(jsonb_build_object('name', emailed_name, 'email', emailed_from)) end as sender, ${noticeOf} as notice
    from submissions left join users on users.id = person_id
      ${ofAll({ marks: marksOf, stateChanges: stateChangesOf, amendments: amendmentsOf, notes: notesOf, messages: messagesOf, teamChanges: teamChangesOf })}
    where form_id = $1 and ${isSeenWith('$2')} order by submitted_at desc, submissions.id desc`,
    [formId, toParameter(parts)],
  )
  // Later, so that no submission has a version that is not here.
  const forms = await readVersions(connection, formId)
  const originals = await readOriginals(connection, formId)
  const { isDelivered, ...telling } = await readTelling(connection, formId)
  const all = [...forms.values()]
  const columns = columnsIn(all)
  const questions = new Map([...forms].map(([version, { pages }]) => [version, questionsOf(pages)]))
  const states = everyStateOf(all)
  const [latest] = all
  const inUse = new Set(latest && statesOf(latest).map(({ id }) => id))
  const submissions = rows.map((found) => {
    const {
      person,
      deliveredTo,
      sender,
      notice,
      language,
      marks: said,
      isReleased,
      accountEmail,
      stateKind,
      ownState,
      stateChanges,
      amendments,
      notes,
      messages,
      isUnanswered,
      teamAnswers,
      teamChanges,
      ...row
    } = found
    const marks = said ?? {}
    const state = stateAmong(states, stateKind, ownState)
    const form = forms.get(row.version)!
    const score = scoreOf(form, row.answers, pointsIn(marks))
    const original = originals.get(row.version)
    const before = original && scoreOf(original, row.answers, pointsIn(marks)).points
    // Without anything that people have said, it is what has just been calculated.
    const isAlone = said ? isCorrectedAlone(form, row.answers) : !score.pending
    const release = score.questions.length > 0 ? releaseOf(telling, { isAlone, isReleased }) : undefined
    const team = teamAnswers ? everyFilled(all, teamAnswers) : []
    /** Only of the ones that somebody is going to read, or among which something is looked for: there can be thousands. */
    let texts: string[] | undefined
    const write = () => {
      const cells = textsOf([
        ...questions.get(row.version)!.map((question) => ({ question, answer: row.answers[question.id] })),
        ...team,
      ])
      return columns.map(({ id }) => cells.get(id) ?? '')
    }
    return {
      ...row,
      ...(person && { person }),
      ...(deliveredTo && { deliveredTo }),
      ...(sender && { sender }),
      ...(notice && { notice }),
      ...(language && { language }),
      get texts() {
        return (texts ??= write())
      },
      ...(score.questions.length > 0 && { score }),
      ...(before !== undefined && before !== score.points && { before }),
      ...(state && { state }),
      // What was done is kept, but it is not seen if the form is no longer a request.
      stateChanges: (state ? (stateChanges ?? []) : []).map(({ state: kind, own, ...change }) => ({
        ...change,
        state: stateAmong(states, kind, own)!,
      })),
      amendments: (state && amendments) ?? [],
      notes: notes ?? [],
      messages: (state && messages) ?? [],
      isUnanswered: state !== undefined && isUnanswered,
      team,
      teamChanges: teamChanges ?? [],
      verdicts: verdictsIn(score, questions.get(row.version)!),
      marks,
      release,
      canChangeRelease:
        release === 'released'
          ? isReleased && (telling.isToldLater || !isAlone)
          : Boolean(release && !score.pending),
      email: person
        ? (accountEmail ?? undefined)
        : (deliveredTo ?? sender?.email ?? emailIn(form, row.answers)),
    }
  })
  for (const { state } of submissions) if (state) inUse.add(state.id)
  const isByPerson = all.some((form) => scoredIn(form).some((question) => correctorOf(question) !== 'itself'))
  return {
    versions: forms,
    columns,
    hasStarts: submissions.some(({ startedAt }) => startedAt),
    hasChanges: submissions.some(({ changedAt }) => changedAt),
    hasPeople: submissions.some(({ person, deliveredTo, sender }) => person ?? deliveredTo ?? sender),
    hasLanguages: submissions.some(({ language }) => language),
    isByPerson,
    isToldLater: telling.isToldLater,
    isReleasing: (isByPerson || telling.isToldLater) && submissions.some(({ release }) => release),
    states: states.filter(({ id }) => inUse.has(id)),
    isDelivered,
    submissions,
  }
}

/** What is read in each column, by its identifier. */
export const textsOf = (
  answered: { question: Question; answer: Answer | undefined }[],
  language?: string,
): Map<string, string> =>
  new Map(
    answered.flatMap(({ question, answer }) => {
      const texts = answer === undefined ? [] : cellsOf(question, answer, language)
      return columnsOf(question).map(({ id }, index) => [id, texts[index] ?? ''] as const)
    }),
  )

async function readTelling(connection: Connection, formId: string) {
  const { rows } = await connection.query<Telling & { isDelivered: boolean }>(
    'select told, is_told_later as "isToldLater", is_delivered as "isDelivered" from forms where id = $1',
    [formId],
  )
  return rows[0]!
}

/** In a scale, each row has its own. */
function verdictsIn({ questions = [] }: Score, all: Question[]): Record<string, Verdict> {
  const byId = new Map(all.map((question) => [question.id, question]))
  return Object.fromEntries(
    questions.flatMap(({ id, verdict, parts }) => {
      const question = byId.get(id)!
      if (question.type !== 'matrix' || !parts) return [[id, verdict]]
      return question.rows.map((row) => [`${id}.${row.id}`, parts[row.id] ? 'right' : 'wrong'])
    }),
  )
}

/** The definition of each version, from the last one to the first one. */
export async function readVersions(connection: Connection, formId: string): Promise<Map<number, Form>> {
  const { rows } = await connection.query<{ number: number; form: Form }>(
    'select number, definition as form from form_versions where form_id = $1 order by number desc',
    [formId],
  )
  return new Map(rows.map(({ number, form }) => [number, form]))
}

/** The versions where something else is right now, as they were published. */
async function readOriginals(connection: Connection, formId: string): Promise<Map<number, Form>> {
  const { rows } = await connection.query<{ number: number; form: Form }>(
    'select number, original as form from form_versions where form_id = $1 and original is not null',
    [formId],
  )
  return new Map(rows.map(({ number, form }) => [number, form]))
}

/** What people answer, and then what the unit fills in. The versions go from the last one to the first one. */
export const columnsIn = (versions: Form[]): TableColumn[] => [
  ...columnsOfAll(versions.map(({ pages }) => questionsOf(pages))),
  ...columnsOfAll(versions.map(teamQuestionsOf)).map((column) => ({ ...column, isOfTeam: true as const })),
]

/** First the questions of the last version, as they are there. Then the ones that are no longer in it. */
function columnsOfAll(versions: Question[][]): Column[] {
  const columns = new Map<string, Column>()
  for (const found of versions.flat().flatMap(columnsOf)) {
    const column = columns.get(found.id)
    if (!column) columns.set(found.id, { ...found })
    // It has been of two types: what both have is a text.
    else if (column.kind !== found.kind) column.kind = 'text'
  }
  return [...columns.values()]
}

/** What somebody has attached, with the name that its question has now. */
export const filesOf = (
  { versions, columns }: Table,
  { version, answers }: Received,
): { question: string; label: string; file: SentFile }[] =>
  questionsOf(versions.get(version)!.pages)
    .filter(({ id, type }) => type === 'file' && answers[id])
    .flatMap(({ id }) => {
      const { label } = columns.find((column) => column.id === id)!
      return (answers[id] as SentFile[]).map((file) => ({ question: id, label, file }))
    })

/** What there is in a column whose answers are not texts: a number, a day or a time. */
export const valueIn = ({ answers, team }: Received, { id, isOfTeam }: TableColumn) =>
  (isOfTeam ? team.find(({ question }) => question.id === id)?.answer : answers[id]) as
    string | number | undefined

/** Whether somebody still has to correct something of it. */
export const isPending = ({ score }: Received): boolean => Boolean(score?.pending)
/** Or to decide it, if it is a request. Also if it has not been corrected in time, or if its person has written. */
export const isToDo = (submission: Received, now = new Date()): boolean =>
  submission.state
    ? submission.isUnanswered ||
      submission.state.phase === 'open' ||
      (submission.correctUntil !== null &&
        submission.state.phase === 'waiting' &&
        submission.correctUntil <= now)
    : isPending(submission)

/** The ones that are in one of the piles, or in one of the states. Without any, all of them. */
export const inPile = (
  submissions: Received[],
  { pile, state }: Pick<SubmissionQuery, 'pile' | 'state'>,
): Received[] =>
  submissions.filter((each) => {
    // An old address can ask for something that it no longer has.
    if (state && each.state && each.state.id !== state) return false
    if (!pile) return true
    if (pile === 'changed') return each.before !== undefined
    if (pile === 'pending') return isPending(each)
    return !isPending(each) && (pile === 'corrected' || each.release === pile)
  })

/** How many there are in each pile, if they are in some. */
export function pilesOf({ isByPerson, isReleasing }: Table, submissions: Received[]) {
  const countOf = (pile: NonNullable<SubmissionQuery['pile']>) => inPile(submissions, { pile }).length
  const changed = countOf('changed')
  if (!isByPerson && !isReleasing && changed === 0) return undefined
  return {
    all: submissions.length,
    ...(isByPerson && { pending: countOf('pending') }),
    ...(isReleasing
      ? { unreleased: countOf('unreleased'), released: countOf('released') }
      : isByPerson && { corrected: countOf('corrected') }),
    ...(changed > 0 && { changed }),
  }
}

/** The submissions that have all the words, in any place. */
export function search({ columns, states, submissions }: Table, text: string, order: Order): Received[] {
  const words = plain(text).split(/\s+/).filter(Boolean)
  const found = words.length === 0 ? submissions : submissions.filter((each) => hasAll(each, words))
  // As they come one after another.
  const placeOf = ({ state }: Received) => state && states.findIndex(({ id }) => id === state.id)
  return inOrder(found, columns, order, order.by === byState ? placeOf : usualKeys[order.by])
}

const addressesOf = ({ person, email, deliveredTo, sender }: Received): string[] =>
  [person?.email, email, deliveredTo, sender?.email].flatMap((each) => each?.toLowerCase() ?? [])
/** What the same person has sent, in the same order. Nothing if nobody knows who it is. */
export function othersOf({ submissions }: Pick<Table, 'submissions'>, submission: Received): Received[] {
  const own = new Set(addressesOf(submission))
  return own.size === 0
    ? []
    : submissions.filter(
        (each) => each.number !== submission.number && addressesOf(each).some((address) => own.has(address)),
      )
}

/** Where it was given, whatever address its account has. Without an account, from where it was sent. */
export const addressOf = ({
  person,
  deliveredTo,
  sender,
}: Pick<Received, 'person' | 'deliveredTo' | 'sender'>) => deliveredTo ?? person?.email ?? sender?.email
/** The one of its account. Without it, the one that an email said. */
export const senderNameOf = ({ person, sender }: Pick<Received, 'person' | 'sender'>) =>
  person?.name ?? sender?.name

function hasAll(
  { number, follows, person, deliveredTo, sender, messages, texts }: Received,
  words: string[],
): boolean {
  const who = [person?.name, person?.email, deliveredTo, sender?.name, sender?.email]
  // Also the number of another one that is now part of it.
  const numbers = [number, ...messages.flatMap(({ arrivedAs }) => arrivedAs ?? [])]
  const all = plain(
    [...numbers.flatMap((each) => [each, each.replace('-', '')]), follows, ...who, ...texts].join('\n'),
  )
  return words.every((word) => all.includes(word))
}

/** Without accents, and in lowercase. */
const plain = (text: string) => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** What they are put in order by, when it is not a question. */
const usualKeys: Record<string, (each: Received) => string | number | undefined> = {
  [byNumber]: ({ number }) => number,
  [byChange]: ({ changedAt }) => changedAt?.toISOString(),
  [byPersonName]: senderNameOf,
  [byPersonEmail]: addressOf,
  [byLanguage]: ({ language }) => language && languageName(language),
  // Not all of them have been asked the same: what counts is how much they have of what they could have.
  [byScore]: ({ score }) => score && score.points / worthOf(score),
}

/** With what is still to be corrected. */
export const worthOf = ({ of, pending }: Score) => of + (pending?.points ?? 0)

function inOrder(
  found: Received[],
  columns: TableColumn[],
  { by, isDescending }: Order,
  usual: ((each: Received) => string | number | undefined) | undefined,
): Received[] {
  const index = columns.findIndex(({ id }) => id === by)
  // An old address can ask for something that does not exist: then, the usual order.
  if (index === -1 && !usual) return by === byDate && !isDescending ? found.toReversed() : found
  // The number of a submission is a code, and not an amount: `2678-3N8Q` goes before `5J8R-GK3R`.
  const isText =
    index === -1
      ? ![byNumber, byScore, byState].includes(by)
      : ['text', 'file'].includes(columns[index]!.kind)
  const keyOf = (each: Received) =>
    (index === -1 ? usual!(each) : isText ? each.texts[index] : valueIn(each, columns[index]!)) ?? ''
  return found
    .map((each) => ({ each, key: keyOf(each) }))
    .toSorted((a, b) => {
      // Without an answer, always at the end.
      if (a.key === '' || b.key === '') return Number(a.key === '') - Number(b.key === '')
      const difference = isText
        ? alphabet.compare(`${a.key}`, `${b.key}`)
        : a.key < b.key
          ? -1
          : +(a.key > b.key)
      return isDescending ? -difference : difference
    })
    .map(({ each }) => each)
}
