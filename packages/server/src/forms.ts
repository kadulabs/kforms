import type { FormList, FormState, Role } from '@kaduforms/api'
import { asOffered, type Form, languagesOf, type Told } from '@kaduforms/core'
import { isAllowed } from './allowlist.ts'
import type { Database } from './database.ts'
import { waitsForUs } from './inbox.ts'
import { isSeen, type Parts } from './parts.ts'

/** What its owner decides, apart from what it says. If it asks for the account, the rest have an effect. */
export interface AnswerSettings {
  /** Nobody answers it: who manages it writes one for each person. */
  isDelivered: boolean
  needsAccount: boolean
  isLimited: boolean
  isAnonymous: boolean
  isOnce: boolean
  /** Who has answered can change it, while it is open. Not if it is anonymous. */
  allowsChanges: boolean
  /** Who has sent a request can withdraw it, while nobody has decided it. */
  allowsWithdrawal: boolean
  /** Who is answering it can ask something about it. */
  takesDoubts: boolean
}
const answerSettings = `is_delivered as "isDelivered", needs_account as "needsAccount", is_limited as "isLimited", is_anonymous as "isAnonymous",
  is_once as "isOnce", allows_changes as "allowsChanges",
  allows_withdrawal as "allowsWithdrawal", takes_doubts as "takesDoubts"`

/** Nobody has to open it nor close it at its time: it is calculated each time that somebody asks. */
export const state = `case when published_version is null then 'draft'
  when is_stopped_for_good then 'closed' when stopped_at is not null then 'suspended'
  when is_delivered then 'delivered'
  when closed_at is not null or closes_at <= now() then 'closed'
  when opens_at > now() then 'scheduled' else 'open' end`

/** While it is reviewed, or if its owner cannot see what it has received, it cannot remove anything nor give it to somebody else. */
export const isHeld = `(stopped_at is not null and (not is_stopped_for_good or hides_submissions))`

/** What who runs the installation has decided, if it has stopped it. */
interface Stopped {
  stoppedAt: Date | null
  isStoppedForGood: boolean
  hidesSubmissions: boolean
  stoppedMessage: string | null
}
const stopped = `stopped_at as "stoppedAt", is_stopped_for_good as "isStoppedForGood",
  hides_submissions as "hidesSubmissions", stopped_message as "stoppedMessage"`

/** A message in the other languages of the form, by their code. */
type MessageIn = Record<string, string>

interface Term {
  opensAt: Date | null
  closesAt: Date | null
  /** For who arrives when it is closed. */
  closedMessage: string | null
  closedMessageIn: MessageIn
  /** In minutes, since somebody begins. */
  timeLimit: number | null
}
const term = `opens_at as "opensAt", closes_at as "closesAt", closed_message as "closedMessage",
  closed_message_in as "closedMessageIn", time_limit as "timeLimit"`

interface Finish {
  /** For who has just answered. */
  finalMessage: string | null
  finalMessageIn: MessageIn
  offersAnother: boolean
  /** Only to who answers with its account, if it is not anonymous. */
  sendsCopy: boolean
  /** What it is told of its score, if it is a questionnaire. */
  told: Told
  /** When somebody publishes it, and not as soon as it is sent. */
  isToldLater: boolean
  /** Each answer can be checked before sending them, if everything is told and there is no time limit. */
  isPractice: boolean
}
const finish = `final_message as "finalMessage", final_message_in as "finalMessageIn", offers_another as "offersAnother", sends_copy as "sendsCopy", told, is_told_later as "isToldLater",
  is_practice as "isPractice"`

export interface FormVersion extends AnswerSettings, Term, Finish {
  formId: string
  /** The one that it has now: it can be found with one that it had before. */
  slug: string
  version: number
  /** The first one with the same questions, if only the help has changed since then. */
  helpOf: number | null
  form: Form
  state: Exclude<FormState, 'draft'>
  isStoppedForGood: boolean
}

/** A message of its owner, for who can read the form in all the languages that it offers. */
export function messageOf(form: Form, message: string | null, messageIn: MessageIn) {
  if (message === null) return {}
  const [, ...others] = languagesOf(form)
  const offered = others.flatMap((language) =>
    messageIn[language] === undefined ? [] : [[language, messageIn[language]]],
  )
  return { message, ...(offered.length > 0 && { messageIn: Object.fromEntries(offered) as MessageIn }) }
}

/** The form of the first parameter, that can be an address that it had before. */
const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

interface Inside {
  slug: string
  name: string
  summary: string | null
}

const withAddress = '(select form_id from form_addresses where slug = $1)'

/** The ones of the home page for somebody, or for who has not signed in, by their title. All of them, or the ones of a section. */
export async function listForms(
  database: Database,
  personId?: string,
  sectionId?: string,
): Promise<FormList> {
  const { rows } = await database.query<{ slug: string; form: Form; section: Inside | null }>(
    `select slug, definition as form, (
      select json_build_object('slug', sections.slug, 'name', name, 'summary', summary)
      from sections where sections.id = forms.section_id
    ) as section
    from forms join form_versions on form_id = forms.id and number = published_version
    where is_listed and ${state} = 'open' and ($2::uuid is null or section_id = $2)
      and (not (needs_account and is_limited) or ${isAllowed('forms.id', '$1')})`,
    [personId, sectionId],
  )
  const sections = new Map(rows.flatMap(({ section }) => (section ? [[section.slug, section]] : [])))
  return {
    forms: rows
      .map(({ slug, form: { language, title, summary, translations }, section }) => ({
        slug,
        // In the other languages, only what is here.
        ...asOffered({
          language,
          title,
          ...(summary !== undefined && { summary }),
          ...(translations && { translations }),
        }),
        ...(section && { section: section.slug }),
      }))
      .toSorted((one, other) => alphabet.compare(one.title, other.title)),
    sections: [...sections.values()]
      .map(({ slug, name, summary }) => ({ slug, name, ...(summary !== null && { summary }) }))
      .toSorted((one, other) => alphabet.compare(one.name, other.name)),
  }
}

/** The version that is published now, or another one that was. Nothing if there is no such form. */
export async function findForm(
  database: Database,
  slug: string,
  version?: number,
): Promise<FormVersion | undefined> {
  const { rows } = await database.query<FormVersion>(
    `select form_id as "formId", slug, number as version, help_of as "helpOf", definition as form,
      ${state} as state, is_stopped_for_good as "isStoppedForGood", ${term}, ${finish}, ${answerSettings}
    from forms join form_versions on form_id = forms.id and number = coalesce($2, published_version)
    where forms.id = ${withAddress} and published_version is not null and trashed_at is null`,
    [slug, version],
  )
  return rows[0]
}

export interface ManagedForm extends AnswerSettings, Term, Finish, Stopped {
  slug: string
  /** Another one, with a few letters. Only if somebody has asked for it. */
  short: string | null
  /** The code of the link with which others copy it, if there is one. */
  template: string | null
  title: string
  /** Only who can change it knows that there is a draft. */
  state: FormState
  /** In which part of the home page. */
  section: string | null
  /** Whether it is in the home page, while it is open. */
  isListed: boolean
  /** Also if it is still not published as one. */
  isQuiz: boolean
  /** A question of the published one says of what each submission is, and one is awaited for each of its options. */
  isExpecting: boolean
  /** The same. */
  isRequest: boolean
  /** What the first question that asks for an email says. */
  emailQuestion: string | null
  /** How many people and groups are in its list. */
  allowed: number
  submissions: number
  lastSubmissionAt: Date | null
  /** Of a request, how many somebody has to review. */
  toReview: number | null
  /** How many of what has been asked about it nobody has answered. */
  doubts: number | null
  role: Role
  /** The name of whose it is: a person, or a group. */
  owner: string
  isOfGroup: boolean
  /** Its address, if it has been checked. */
  ownerEmail: string | null
  /** The one in which it is being written, and then the others that it has, also the ones that are not offered yet. */
  languages: string[]
  /** How many people receive an email with each submission. */
  notified: number
}

export interface Membership {
  formId: string
  role: Role
  /** Which submissions it sees, if it does not see all of them. */
  parts: Parts
  /** Who runs the installation does not let anybody remove anything of it. */
  isHeld: boolean
  /** Nor see what it has received. */
  hidesSubmissions: boolean
}

const isKnown = `(trashed_at is null and (form_access.role > 'viewer' or published_version is not null))`

/** What somebody can do with a form. Nothing if it does not exist, or is not its own nor shared with it. */
export async function findMembership(
  database: Database,
  slug: string,
  personId: string,
): Promise<Membership | undefined> {
  const { rows } = await database.query<Membership>(
    // If it is for everybody, from now on it is also in its list of forms.
    `with form as (
      select id, published_version, hides_submissions, ${isHeld} as is_held, greatest(everyone_role,
        (select role from form_access where form_id = forms.id and user_id = $2)) as role,
        (select parts from form_access where form_id = forms.id and user_id = $2) as parts
      from forms where id = ${withAddress} and trashed_at is null
    ), known as (
      select * from form where role > 'viewer' or (role is not null and published_version is not null)
    ), visit as (
      insert into form_visits (form_id, user_id) select id, $2 from known
      where not exists (select from form_access where form_id = known.id and user_id = $2) on conflict do nothing
    )
    select id as "formId", role, case when role < 'viewer' then parts end as parts, is_held as "isHeld", hides_submissions as "hidesSubmissions" from known`,
    [slug, personId],
  )
  return rows[0]
}

/** Whether there is any that somebody can see or, at least, do that with it. */
export async function hasForms(
  database: Database,
  personId: string,
  role: Role = 'summary',
): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from form_access join forms on forms.id = form_id where user_id = $1 and ${isKnown}
      and role >= $2 limit 1`,
    [personId, role],
  )
  return rowCount === 1
}

/** The ones that somebody has created or can see, or only one. First, the ones that have changed or received something later. */
export async function listFormsOf(
  database: Database,
  personId: string,
  formId?: string,
): Promise<ManagedForm[]> {
  const { rows } = await database.query<ManagedForm>(
    `with mine as materialized (
      -- Who only sees the summary knows how many there are.
      select form_id, role, case when role > 'summary' then parts end as parts
      from form_access where user_id = $1 and form_id = coalesce($2, form_id)
    ), received as (
      -- Of all its forms together: to look for the ones of each form would be to go through all of them many times.
      select form_id, count(*)::integer as submissions, max(submitted_at) as "lastSubmissionAt"
      from (
        select form_id, submitted_at from submissions where form_id in (select form_id from mine where parts is null)
        -- Apart, because then it is not enough with an index.
        union all select form_id, submitted_at from submissions join mine using (form_id)
        where parts is not null and is_in_parts(answers, parts)
      ) as seen group by form_id
    )
    select slug, short, template_code as template, coalesce(definition, draft) ->> 'title' as title,
      coalesce(submissions, 0) as submissions, "lastSubmissionAt",
      ${state} as state, ${stopped}, ${term}, ${finish},
      is_listed as "isListed", section_id as section, ${answerSettings},
      coalesce((definition -> 'quiz')::boolean, (draft -> 'quiz')::boolean, false) as "isQuiz",
      coalesce((definition -> 'request')::boolean, (draft -> 'request')::boolean, false) as "isRequest",
      coalesce(definition @? '$.pages[*].blocks[*].questions[*].expected', false) as "isExpecting",
      jsonb_path_query_first(coalesce(definition, draft), '$.pages[*].blocks[*].questions[*] ? (@.type == "email").label') #>> '{}' as "emailQuestion",
      case when (definition -> 'request')::boolean and not hides_submissions and form_access.role > 'summary'
        then (select count(*)::integer from submissions
          where submissions.form_id = forms.id and ${waitsForUs} and ${isSeen('parts')}) end as "toReview",
      case when form_access.role >= 'viewer' and not hides_submissions then (
        select case when takes_doubts or count(*) > 0 then count(*) filter (where settled_at is null) end::integer
        from doubts where doubts.form_id = forms.id) end as doubts,
      (select count(*)::integer from form_allowlist where form_allowlist.form_id = forms.id) as allowed,
      form_access.role, form_owners.name as owner, form_owners.email as "ownerEmail", is_group as "isOfGroup",
      array[draft ->> 'language'] || array(select jsonb_object_keys(draft -> 'translations')) as languages,
      (select count(*)::integer from notices where notices.form_id = forms.id) as notified
    from mine as form_access
      join forms on forms.id = form_access.form_id
      left join form_versions on form_versions.form_id = forms.id and number = published_version
      join form_owners on form_owners.form_id = forms.id
      left join received on received.form_id = forms.id
    where ${isKnown}
    order by greatest(draft_saved_at, "lastSubmissionAt") desc, forms.id desc`,
    [personId, formId],
  )
  return rows
}
