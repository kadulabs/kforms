import type { LinkedSubmission, NextForm, NextFormChoice, NextFormDraft, NextFormList } from '@kaduforms/api'
import {
  type Answers,
  asOffered,
  bringAnswers,
  type Brought,
  canBring,
  everyStateOf,
  type Filled,
  filledIn,
  type Form,
  newForm,
  ownNumber,
  questionsOf,
  questionsToBring,
  toldOf,
  type Unlinked,
  withoutWho,
} from '@kaduforms/core'
import { isAllowed } from './allowlist.ts'
import type { Database } from './database.ts'
import { state } from './forms.ts'
import { stateAmong } from './requests.ts'

// After a form, others can be offered that begin with some of its answers: the justification of an aid once it is accepted, or the
// certificate of a course. What is sent then is linked to what was sent before.

interface Found {
  number: string
  formId: string
  /** As it was answered, and the last version, that says what the unit fills in. */
  form: Form
  latest: Form
  answers: Answers
  teamAnswers: Answers | null
  language: string | null
  stateKind: string | null
  ownState: string | null
  personId: string | null
  isAnonymous: boolean
  /** The ones in which the next one is offered. */
  states: string[] | null
  brought: Brought
  slug: string
  next: Form
  needsAccount: boolean
  isNextAnonymous: boolean
  isTimed: boolean
}

/**
 * The forms that can be answered now after what has been sent with that key. Without the ones that its person has already answered, if
 * they only take one, or that are not for it.
 */
export async function offerNext(database: Database, key: string): Promise<NextForm[]> {
  const { rows } = await database.query<Found>(
    `with sent as (
      select submissions.number, submissions.form_id, answers, team_answers, submissions.language, submissions.state, own_state, person_id,
        needs_account and is_anonymous as is_anonymous, definition as form,
        (select latest.definition from form_versions as latest where latest.form_id = forms.id and latest.number = published_version) as latest
      from submissions join forms on forms.id = submissions.form_id
        join form_versions on form_versions.form_id = forms.id and form_versions.number = version
      where key = $1 and submissions.state is distinct from 'withdrawn'
    )
    select sent.number, sent.form_id as "formId", sent.form, sent.latest, sent.answers, sent.team_answers as "teamAnswers", sent.language,
      sent.state as "stateKind", sent.own_state as "ownState", sent.person_id as "personId", sent.is_anonymous as "isAnonymous",
      next_forms.states, brought, offered.*
    from sent join next_forms on next_forms.form_id = sent.form_id
      cross join lateral (
        select slug, definition as next, needs_account as "needsAccount", is_anonymous as "isNextAnonymous", time_limit is not null as "isTimed"
        from forms join form_versions on form_versions.form_id = forms.id and number = published_version
        where forms.id = next_id and trashed_at is null and ${state} = 'open' and not (needs_account and sent.person_id is not null and (
          is_once and exists (select from respondents where respondents.form_id = forms.id and user_id = sent.person_id)
          or is_limited and not ${isAllowed('forms.id', 'sent.person_id')}))
      ) as offered
    order by added_at, next_id`,
    [key],
  )
  return rows.filter(isItsTime).map((found) => {
    const { slug, next, brought, number, language, needsAccount, personId } = found
    const { language: main, title, summary, translations } = next
    return {
      slug,
      ...asOffered({
        language: main,
        title,
        ...(summary !== undefined && { summary }),
        ...(translations && { translations }),
      }),
      ...(needsAccount && personId !== null && { personId }),
      answers: bringAnswers(next, withoutWho(brought, whyUnlinked(found)), {
        number,
        filled: filledOf(found),
        language: language ?? found.form.language,
      }),
      ...(!whyUnlinked(found) && { after: key }),
    }
  })
}

/** In which state it is now, if its form is a request. */
const stateIdOf = ({ latest, form, stateKind, ownState }: Found) =>
  latest.request ? stateAmong(everyStateOf([latest, form]), stateKind, ownState)?.id : undefined

function isItsTime(found: Found): boolean {
  const now = stateIdOf(found)
  return now === undefined || found.states === null || found.states.includes(now)
}

/** What was answered, and what its person reads of what the unit has filled in. */
function filledOf(found: Found): Filled[] {
  const { form, latest, answers, teamAnswers } = found
  return [
    ...filledIn(questionsOf(form.pages), answers),
    ...(teamAnswers ? toldOf(latest, { form, answers }, teamAnswers, stateIdOf(found)) : []),
  ]
}

/**
 * Only if in both it is known who it is, or in none: if not, one of them would say of whom the other one is. What is anonymous is not
 * linked to anything. With a time limit, what is being written is already in the server, and it does not know where it comes from.
 */
function whyUnlinked(found: Found): Unlinked | undefined {
  const { isAnonymous, personId, needsAccount, isNextAnonymous, isTimed } = found
  if (isAnonymous || (needsAccount && isNextAnonymous)) return 'anonymous'
  if (needsAccount !== (personId !== null)) return 'account'
  return isTimed ? 'time-limit' : undefined
}

/** The identifier of the one before, with the same conditions. The parameters are its key, the form that is sent and who sends it, if it is kept. */
export const idOfBefore = (key: string, formId: string, personId: string) => `(
  select before.id from submissions as before join next_forms on next_forms.form_id = before.form_id and next_id = ${formId}
    join forms as former on former.id = before.form_id
  where before.key = ${key} and before.person_id is not distinct from ${personId} and not (former.needs_account and former.is_anonymous)
)`

const linked = `jsonb_build_object('number', linked.number, 'title', coalesce(its.definition #>> array['translations', linked.language, 'texts', 'title', 'text'], its.definition ->> 'title'),
  'language', case when its.definition #>> array['translations', linked.language, 'texts', 'title', 'text'] is null then its.definition ->> 'language' else linked.language end)`
const fromLinked = `submissions as linked join form_versions as its on its.form_id = linked.form_id and its.number = linked.version`
/** The one after which it was sent, and the ones that were sent after it. In a query that has the submission. */
export const beforeIt = `(select ${linked} from ${fromLinked} where linked.id = submissions.after_id)`
export const afterIt = `(select jsonb_agg(${linked} order by linked.submitted_at, linked.id) from ${fromLinked} where linked.after_id = submissions.id)`

export interface Links {
  follows?: LinkedSubmission
  followedBy?: LinkedSubmission[]
}

/** For who manages the form: with the address of the ones that it can also open. */
export async function readLinks(
  database: Database,
  { formId, number, personId }: { formId: string; number: string; personId: string },
): Promise<Links> {
  const { rows } = await database.query<{ isBefore: boolean; link: LinkedSubmission }>(
    `select linked.id = submissions.after_id as "isBefore", jsonb_strip_nulls(${linked} || jsonb_build_object('slug', (
        select slug from forms join form_access on form_access.form_id = forms.id
        where forms.id = linked.form_id and user_id = $3 and trashed_at is null and not hides_submissions
          and (parts is null or is_in_parts(linked.answers, parts))))) as link
    from submissions join ${fromLinked} on linked.id = submissions.after_id or linked.after_id = submissions.id
    where submissions.form_id = $1 and submissions.number = $2 order by linked.submitted_at, linked.id`,
    [formId, number, personId],
  )
  const before = rows.find(({ isBefore }) => isBefore)
  const after = rows.filter(({ isBefore }) => !isBefore).map(({ link }) => link)
  return { ...(before && { follows: before.link }), ...(after.length > 0 && { followedBy: after }) }
}

/** How a form is now: as it is published or, if it still is not, as it is being written. */
const asItIs = `coalesce((select definition from form_versions where form_id = forms.id and number = published_version), draft)`
/** Why it would not be linked to the one before, of which it is said whether it hides who sends it and whether it knows who it is. */
const unlinked = (
  hidesWho: string,
  knowsWho: string,
) => `case when ${hidesWho} or needs_account and is_anonymous then 'anonymous'
  when needs_account <> ${knowsWho} then 'account'
  when time_limit is not null then 'time-limit' end`
const hidesWho = 'needs_account and is_anonymous'
const knowsWho = 'needs_account or is_delivered'

/** The ones that a form offers, in the order in which they were added. */
export async function listNext(database: Database, formId: string): Promise<NextFormList['next']> {
  const { rows } = await database.query<{
    form: Form
    next: Form
    slug: string
    state: NextFormList['next'][number]['state']
    unlinked: Unlinked | null
    states: string[] | null
    brought: Brought
  }>(
    `select before_it as form, offered.*, states, brought
    from (select ${asItIs} as before_it, ${hidesWho} as hides_who, ${knowsWho} as knows_who from forms where id = $1) as former
      cross join next_forms cross join lateral (
      select slug, ${state} as state, ${asItIs} as next, ${unlinked('hides_who', 'knows_who')} as unlinked
      from forms where id = next_id and trashed_at is null
    ) as offered
    where form_id = $1 order by added_at, next_id`,
    [formId],
  )
  return rows.map(({ form, next, slug, state: now, unlinked: why, states, brought }) => {
    const known = form.request ? everyStateOf([form]) : []
    const some = known.filter(({ id }) => states?.includes(id))
    return {
      slug,
      title: next.title,
      state: now,
      ...(states !== null && known.length > 0 && { states: some }),
      brought: Object.keys(possibleOf(form, next, brought, why)).length,
    }
  })
}

/** What each question can still begin with. Both forms can have changed since it was chosen. */
function possibleOf(form: Form, next: Form, chosen: Brought, why: Unlinked | null): Brought {
  const brought = withoutWho(chosen, why ?? undefined)
  const sources = new Map(questionsToBring(form).map((question) => [question.id, question]))
  return Object.fromEntries(
    questionsOf(next.pages).flatMap((to) => {
      const from = Object.hasOwn(brought, to.id) ? brought[to.id]! : undefined
      if (from === undefined) return []
      const source = sources.get(from)
      const isPossible = from === ownNumber ? to.type === 'text' : source && canBring(to, source)
      return isPossible ? [[to.id, from]] : []
    }),
  )
}

interface Pair {
  formId: string
  nextId: string
}

/**
 * Both forms, and what is already decided. Somebody who changes this one can have chosen a form that the others cannot see: to them,
 * only what is read by who answers it.
 */
export async function readNext(
  database: Database,
  { formId, nextId }: Pair,
  seesNext: boolean,
): Promise<NextFormDraft | undefined> {
  const { rows } = await database.query<{
    form: Form
    next: Form
    state: NextFormDraft['state']
    unlinked: Unlinked | null
    states: string[] | null
    brought: Brought | null
  }>(
    `select before_it as form, ${asItIs} as next, ${state} as state, states, brought,
      ${unlinked('hides_who', 'knows_who')} as unlinked
    from (
      select id as former_id, ${asItIs} as before_it, ${hidesWho} as hides_who, ${knowsWho} as knows_who
      from forms where id = $1
    ) as former cross join forms left join next_forms on form_id = former_id and next_id = forms.id
    where forms.id = $2 and trashed_at is null`,
    [formId, nextId],
  )
  if (!rows[0]) return undefined
  const { form, next, state: now, unlinked: why, states, brought } = rows[0]
  const known = form.request ? everyStateOf([form]).filter(({ kind }) => kind !== 'withdrawn') : []
  const some = states?.filter((id) => known.some((each) => each.id === id)) ?? []
  const isHidden = !seesNext && now === 'draft'
  return {
    form,
    next: seesNext ? next : asOffered(isHidden ? { ...newForm(next.title), language: next.language } : next),
    ...(isHidden && { isHidden }),
    state: now,
    ...(why && { unlinked: why }),
    states: known,
    ...(brought && {
      choice: { ...(some.length > 0 && { states: some }), brought: possibleOf(form, next, brought, why) },
    }),
  }
}

/** The form with that address, if somebody has already chosen it. */
export async function findNext(
  database: Database,
  formId: string,
  slug: string,
): Promise<string | undefined> {
  const { rows } = await database.query<{ id: string }>(
    `select next_id as id from next_forms join form_addresses on form_addresses.form_id = next_id
    where next_forms.form_id = $1 and slug = $2`,
    [formId, slug],
  )
  return rows[0]?.id
}

/** Offer it, or change how. It returns false if there are already too many. */
export async function chooseNext(
  database: Database,
  { formId, nextId }: Pair,
  { states, brought }: NextFormChoice,
  most: number,
): Promise<boolean> {
  const { rowCount } = await database.query(
    `insert into next_forms (form_id, next_id, states, brought) select $1, $2, $3, $4
    where (select count(*) from next_forms where form_id = $1 and next_id <> $2) < $5
    on conflict (form_id, next_id) do update set states = excluded.states, brought = excluded.brought`,
    [formId, nextId, states ?? null, JSON.stringify(brought), most],
  )
  return rowCount === 1
}

/** What was already sent after it stays linked. */
export async function stopOffering(database: Database, { formId, nextId }: Pair): Promise<void> {
  await database.query('delete from next_forms where form_id = $1 and next_id = $2', [formId, nextId])
}
