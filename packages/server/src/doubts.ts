import type { AskedDoubt, DoubtList, DoubtReply, Doubts, NewDoubt, OwnDoubt } from '@kaduforms/api'
import {
  type Answer,
  answerLines,
  checkPage,
  type Form,
  type FormPart,
  helpPlaces,
  languagesOf,
  type Page,
  partsIn,
  questionsOf,
  readText,
  translated,
} from '@kaduforms/core'
import { mayAnswer } from './allowlist.ts'
import type { Database } from './database.ts'
import { type FormVersion, state } from './forms.ts'
import { readOpinions } from './help-opinions.ts'
import { notTakenBy, type Refused } from './taking-doubts.ts'

// What who is answering a form asks about it. Who sees all its submissions answers it, and each person reads the answer where it
// asked, with the ones that it has sent, and in its email.

interface Asked {
  id: string
  part: string
  text: string
  askedAt: Date
  closedAt: Date | null
  answer: string | null
}
const asked = `doubts.id, part, text, asked_at as "askedAt", doubts.settled_at as "closedAt", answer`

const toOwn = ({ id, part, text, askedAt, closedAt, answer }: Asked): OwnDoubt => ({
  id,
  part,
  text,
  askedAt: askedAt.toISOString(),
  ...(closedAt && { closedAt: closedAt.toISOString() }),
  ...(answer !== null && { answer }),
})

interface Asking {
  /** Nothing if it has not signed in, or if nobody asks it to do it. */
  personId: string | undefined
  sendsEmail: boolean
}

/**
 * What who is answering a form needs to ask something. Nothing if it does not take doubts, or if the answer could not reach who
 * asks: without an account and without a server of email.
 */
export async function doubtsFor(
  database: Database,
  slug: string,
  { personId, sendsEmail }: Asking,
): Promise<Doubts | undefined> {
  const { rows } = await database.query<{ formId: string; email: string | null }>(
    `select forms.id as "formId", case when is_email_verified then email end as email
    from forms left join users on users.id = $2
    where slug = $1 and takes_doubts and (users.id is not null or not needs_account)`,
    [slug, personId],
  )
  if (!rows[0] || (!personId && !sendsEmail)) return undefined
  if (!personId) return { isKnown: false, own: [] }
  const { formId, email } = rows[0]
  const { rows: own } = await database.query<Asked>(
    `select ${asked} from doubts where form_id = $1 and person_id = $2 order by asked_at, id`,
    [formId, personId],
  )
  return { isKnown: true, ...(sendsEmail && email && { to: email }), own: own.map(toOwn) }
}

/** The files are already in the server, but nobody else can open them until they are sent. */
const isToAttach = ({ type }: Page['blocks'][number]['questions'][number]) => type !== 'file'

/** What somebody had written in the page where it asks. Only of its questions: the rest is not of this. */
function answersIn(
  { page }: FormPart,
  answers: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const ids = new Set(
    questionsOf([page])
      .filter(isToAttach)
      .map(({ id }) => id),
  )
  const own = Object.entries(answers).filter(([id]) => ids.has(id))
  return own.length > 0 ? Object.fromEntries(own) : undefined
}

/**
 * Keep what somebody asks. It returns why it has not been kept, if it has not. Also when the form is already closed: somebody can
 * be correcting what it sent.
 */
export async function ask(
  database: Database,
  found: FormVersion,
  { key, version, part: asksAbout, text, language, answers, email }: NewDoubt & { email?: string },
  { personId, sendsEmail }: Asking,
): Promise<Refused | undefined> {
  const { formId, form, needsAccount, isAnonymous } = found
  const reason = notTakenBy(found)
  if (reason) return reason
  const asker = email && !needsAccount ? undefined : personId
  if (!asker && (needsAccount || !email)) return 'not_signed_in'
  if (!asker && !sendsEmail) return 'not_taken'
  if (asker && needsAccount && !(await mayAnswer(database, formId, asker))) return 'not_allowed'
  const part = partsIn(form).find(({ id }) => id === asksAbout)
  const said = text.trim()
  if (!part || !said) return 'invalid_request'
  // What is asked has a name, and what is answered must not have it.
  const own = answers && !(needsAccount && isAnonymous) ? answersIn(part, answers) : undefined
  await database.query(
    `insert into doubts (id, form_id, version, part, text, language, person_id, email, answers)
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9) on conflict do nothing`,
    [key, formId, version, part.id, said, language, asker, asker ? null : email, own && JSON.stringify(own)],
  )
  return undefined
}

/** The most that are read at once of the ones that wait for nothing. */
const mostClosed = 300

interface Row extends Asked {
  version: number
  language: string | null
  person: string | null
  email: string
  answers: Record<string, unknown> | null
  closedBy: string | null
  emailState: 'waiting' | 'sent' | 'failed' | null
}

/** All that has been asked about a form, next to the help that each part of it has now. */
export async function readDoubts(
  database: Database,
  formId: string,
  sendsEmail: boolean,
): Promise<DoubtList> {
  const { rows: versions } = await database.query<{ version: number; form: Form; isLast: boolean }>(
    `select number as version, definition as form, number = published_version as "isLast"
    from form_versions join forms on forms.id = form_id
    where form_id = $1 and (number = published_version
      or exists (select from doubts where doubts.form_id = $1 and doubts.version = number)
      or exists (select from help_opinions where help_opinions.form_id = $1 and help_opinions.version = number))`,
    [formId],
  )
  const { rows } = await database.query<Row>(
    `with closed as (
      select id from doubts where form_id = $1 and settled_at is not null order by settled_at desc limit ${mostClosed}
    )
    select ${asked}, version, language, answers, asker.name as person, coalesce(asker.email, doubts.email) as email,
      closer.name as "closedBy",
      case when send_at is not null then 'waiting' when failure is not null then 'failed' when sent_at is not null then 'sent' end as "emailState"
    from doubts left join users asker on asker.id = person_id left join users closer on closer.id = settled_by
    where form_id = $1 and (doubts.settled_at is null or doubts.id in (select id from closed))
    order by doubts.settled_at desc nulls first, asked_at, doubts.id`,
    [formId],
  )
  const { rows: totals } = await database.query<{ open: number; closed: number }>(
    `select count(*) filter (where settled_at is null)::integer as open, count(settled_at)::integer as closed
    from doubts where form_id = $1`,
    [formId],
  )
  const last = versions.find(({ isLast }) => isLast)
  const now = last ? partsIn(last.form) : []
  const before = new Map(
    versions.map(({ version, form }) => [version, new Map(partsIn(form).map((part) => [part.id, part]))]),
  )
  const order = new Map(now.map(({ id }, index) => [id, index]))
  const opinions = last && (await readOpinions(database, formId, { versions, last: last.form }))
  const byPart = Map.groupBy(rows, ({ part }) => part)
  // Also the ones that nobody has asked about: what they explain can be wrong.
  for (const { id, kind } of now)
    if (!byPart.has(id) && readText(last!.form, helpPlaces({ id, kind }).moreHelp)?.text) byPart.set(id, [])
  const openOf = (some: Row[]) => some.filter(({ closedAt }) => closedAt === null).length
  const parts = [...byPart]
    .map(([id, some]) => ({ id, some, open: openOf(some), place: order.get(id) ?? Infinity }))
    .toSorted((a, b) => b.open - a.open || (a.place === b.place ? 0 : a.place - b.place))
    .map(({ id, some }) => {
      const current = now[order.get(id) ?? -1]
      const part = current ?? before.get(some[0]!.version)!.get(id)!
      const pages = (current ? last! : versions.find(({ version }) => version === some[0]!.version)!).form
        .pages
      const { kind, name, page } = part
      return {
        part: id,
        kind,
        name,
        ...(pages.length > 1 && { page: { number: pages.indexOf(page) + 1, title: page.title.trim() } }),
        ...(!current && { isGone: true }),
        ...(current && helpOfPart(last!.form, part)),
        ...(part.isToAccept && { isToAccept: true }),
        ...(current && opinions?.[id] && { opinions: opinions[id] }),
        doubts: some.map((row) => toReceived(row, before.get(row.version)!.get(id)!)),
      }
    })
  return {
    ...totals[0]!,
    sendsEmail,
    ...(last && { published: { version: last.version, language: last.form.language } }),
    parts,
  }
}

/** What a part explains, in each language. */
function helpOfPart(form: Form, part: FormPart) {
  const places = helpPlaces(part)
  const inOne = (language?: string) => {
    const [help, moreHelp] = [places.help, places.moreHelp].map((key) =>
      readText(form, language ? `${language}/${key}` : key),
    )
    const format = {
      ...(help?.marks && { help: help.marks }),
      ...(moreHelp?.marks && { moreHelp: moreHelp.marks }),
    }
    return {
      ...(help?.text && { help: help.text }),
      ...(moreHelp?.text && { moreHelp: moreHelp.text }),
      ...(Object.keys(format).length > 0 && { format }),
    }
  }
  const [, ...others] = languagesOf(form)
  return {
    ...inOne(),
    ...(others.length > 0 && {
      translations: Object.fromEntries(others.map((language) => [language, inOne(language)])),
    }),
  }
}

function toReceived(row: Row, part: FormPart): DoubtList['parts'][number]['doubts'][number] {
  const { id, text, askedAt, person, email, language, answers, closedAt, closedBy, answer, emailState } = row
  return {
    id,
    text,
    askedAt: askedAt.toISOString(),
    ...(person !== null && { person }),
    email,
    ...(language !== null && { language }),
    ...(answers && { answered: linesIn(part.page, answers) }),
    ...(closedAt && {
      closed: {
        at: closedAt.toISOString(),
        by: closedBy ?? '',
        ...(answer !== null && { answer }),
        ...(emailState && { email: emailState }),
      },
    }),
  }
}

/** What had been written, also what was not right: the doubt can be because of that. */
function linesIn(page: Page, written: Record<string, unknown>): { label: string; lines: string[] }[] {
  const { answers } = checkPage(page, written)
  return questionsOf([page]).flatMap((question) => {
    const { id, label } = question
    if (!Object.hasOwn(written, id)) return []
    const answer: Answer | undefined = answers[id]
    if (answer !== undefined) return [{ label, lines: answerLines(question, answer) }]
    const raw = written[id]
    return typeof raw === 'string' || typeof raw === 'number'
      ? [{ label, lines: [`${raw}`.slice(0, 500)] }]
      : []
  })
}

interface Replying {
  formId: string
  /** Who answers them. */
  personId: string
  sendsEmail: boolean
}

/**
 * Answer some of them with the same text or, without it, close them: they do not need one. It returns which ones. One that
 * somebody else has answered meanwhile stays as it is.
 */
export async function replyToDoubts(
  database: Database,
  { formId, personId, sendsEmail }: Replying,
  { doubts, answer }: DoubtReply,
): Promise<string[]> {
  const said = answer?.trim() || null
  const { rows } = await database.query<{ id: string }>(
    `update doubts set settled_at = now(), settled_by = $3, answer = $4::text,
      send_at = case when $4::text is not null and $5 and (person_id is null
        or exists (select from users where id = person_id and is_email_verified)) then now() end
    where form_id = $1 and id = any($2) and answer is null and ($4::text is not null or settled_at is null) returning id`,
    [formId, doubts, personId, said, sendsEmail],
  )
  return rows.map(({ id }) => id)
}

/** The ones of somebody, in all the forms. First, the one that has been asked or answered last. */
export async function listAsked(database: Database, personId: string): Promise<AskedDoubt[]> {
  const { rows } = await database.query<
    Asked & { slug: string; form: Form; language: string | null; isOpen: boolean }
  >(
    `select ${asked}, doubts.language, slug, definition as form, ${state} = 'open' as "isOpen"
    from doubts join forms on forms.id = doubts.form_id
      join form_versions on form_versions.form_id = forms.id and number = version
    where person_id = $1 and trashed_at is null and stopped_at is null
    order by coalesce(doubts.settled_at, asked_at) desc, doubts.id limit 200`,
    [personId],
  )
  return rows.map(({ slug, form, language, isOpen, ...doubt }) => {
    const read = translated(form, language ?? form.language)
    const about = partsIn(read).find(({ id }) => id === doubt.part)?.name
    return {
      ...toOwn(doubt),
      title: read.title,
      language: read.language,
      ...(about && { about }),
      ...(isOpen && { slug }),
    }
  })
}
