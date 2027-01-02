import type { FormState, GivenRole } from '@kaduforms/api'
import { type Connection, type Database, inTransaction } from './database.ts'
import { passDoubtNotices } from './doubt-notices.ts'
import { isHeld, state } from './forms.ts'
import { mostAccessEmails } from './sharing.ts'

// To hand over a form to another person or to a group. It is whose it was until it is accepted, and then only that changes.

/** The days that there are to accept it, without the one in which it is asked. */
const daysToAccept = 14

/** Somebody, by its address, or the people of a group. */
export type To = { email: string } | { group: string }

interface NewHandover {
  to: To
  /** What whose it was can do then. Nothing to leave it. */
  roleAfter: GivenRole | undefined
  /** Who asks. */
  by: string
  /** Whether it is told by email. */
  isTold: boolean
  timeZone: string
}

/** What happens when it is asked: if nobody else has to accept it, it is already done. */
export type Outcome = 'asked' | 'done' | 'is_theirs' | 'unknown_group' | 'too_many'

/** Ask somebody to take a form. If another one had been asked, it is not any more. */
export const askToTake = (
  database: Database,
  formId: string,
  { to, roleAfter, by, isTold, timeZone }: NewHandover,
): Promise<Outcome> =>
  inTransaction(database, async (connection) => {
    await connection.query('select from forms where id = $1 for update', [formId])
    const [email, group] = 'email' in to ? [to.email.toLowerCase(), null] : [null, to.group]
    const { rows } = await connection.query<{
      isTheirs: boolean
      isKnown: boolean
      isOwn: boolean
      isNotified: boolean
    }>(
      `select
        exists (select from form_members where form_id = $1 and role = 'owner' and user_id in
          (select id from users where lower(email) = $2 and is_email_verified)
          union all select from form_groups where form_id = $1 and role = 'owner' and name = $3) as "isTheirs",
        coalesce($3 = any(groups) or (lower(email) = $2 and is_email_verified), false) as "isOwn",
        $3::text is null or exists (select from users where $3 = any(groups)) as "isKnown",
        exists (select from notices where form_id = $1 and user_id = $4) as "isNotified"
      from users where id = $4`,
      [formId, email, group, by],
    )
    const { isTheirs, isKnown, isOwn, isNotified } = rows[0]!
    if (isTheirs) return 'is_theirs'
    // Until somebody of it enters, nobody could accept it. It is likely to be written wrong.
    if (!isKnown) return 'unknown_group'
    // Who gives it to its own group enters with it. Its own place is only to go on receiving the notices.
    if (isOwn) {
      await handOver(
        connection,
        formId,
        group === null ? { personId: by } : { group },
        isNotified ? 'editor' : null,
      )
      return 'done'
    }
    if (isTold && email && !(await tell(connection, { formId, email, by, about: 'asked' }))) return 'too_many'
    await connection.query(
      `insert into handovers (form_id, asked_by, email, group_name, role_after, until)
      values ($1, $2, $3, $4, $5, ${lastMoment})
      on conflict (form_id) do update set asked_by = excluded.asked_by, email = excluded.email,
        group_name = excluded.group_name, role_after = excluded.role_after, until = excluded.until, ended = null`,
      [formId, by, email, group, roleAfter, timeZone],
    )
    return 'asked'
  })

/** The end of a day of the university, so that the date that is written is a whole day. */
const lastMoment = `(date_trunc('day', now() at time zone $6) + interval '${daysToAccept + 1} days' - interval '1 second')
  at time zone $6`

interface Told {
  formId: string
  email: string
  by: string
  about: 'asked' | 'accepted' | 'declined'
}

/** The same person is not told the same again until a day later. It returns false if who does it has told too many people today. */
async function tell(connection: Connection, { formId, email, by, about }: Told): Promise<boolean> {
  const { rowCount } = await connection.query(
    `insert into access_emails (form_id, email, sent_by, about) select $1, $2, $3, $4
    where (select count(*) from access_emails where sent_by = $3 and created_at > now() - interval '1 day') < $5
    on conflict (form_id, email, about) do update set sent_by = excluded.sent_by returning id`,
    [formId, email, by, about, mostAccessEmails],
  )
  return rowCount === 1
}

/** The address, the QR code, the submissions and who else can enter stay as they are. */
async function handOver(
  connection: Connection,
  formId: string,
  to: { personId: string } | { group: string },
  roleAfter: GivenRole | null,
): Promise<void> {
  if ('personId' in to) await passDoubtNotices(connection, formId, to.personId)
  for (const table of ['form_members', 'form_groups'])
    await (roleAfter
      ? connection.query(`update ${table} set role = $2 where form_id = $1 and role = 'owner'`, [
          formId,
          roleAfter,
        ])
      : connection.query(`delete from ${table} where form_id = $1 and role = 'owner'`, [formId]))
  await ('group' in to
    ? connection.query(
        `insert into form_groups (form_id, name, role) values ($1, $2, 'owner')
        on conflict (form_id, name) do update set role = 'owner', part = null`,
        [formId, to.group],
      )
    : connection.query(
        `insert into form_members (form_id, user_id, role) values ($1, $2, 'owner')
        on conflict (form_id, user_id) do update set role = 'owner', part = null, is_by_link = false`,
        [formId, to.personId],
      ))
  await connection.query('delete from handovers where form_id = $1', [formId])
}

export interface Asked {
  /** The name of who has been asked, its address if it has never entered, or the group. */
  to: string
  isGroup: boolean
  askedBy: string
  by: string
  until: Date
  ended: 'declined' | 'expired' | null
}

const nameOfAsked = `coalesce(group_name,
  (select name from users where lower(users.email) = handovers.email and is_email_verified limit 1), handovers.email)`
const isPending = 'ended is null and until >= now()'

/** For whose the form is. Also if it has already ended without being accepted. */
export async function findAsked(database: Database, formId: string): Promise<Asked | undefined> {
  const { rows } = await database.query<Asked>(
    `select ${nameOfAsked} as "to", group_name is not null as "isGroup", asked_by as "askedBy", users.name as by, until,
      case when ${isPending} then null else coalesce(ended, 'expired') end as ended
    from handovers join users on users.id = asked_by where form_id = $1`,
    [formId],
  )
  return rows[0]
}

/** Also to stop saying how it ended. */
export async function cancelHandover(database: Database, formId: string): Promise<void> {
  await database.query('delete from handovers where form_id = $1', [formId])
}

export interface Offered {
  slug: string
  title: string
  by: string
  /** Nothing if it is to a person. */
  group: string | null
  until: Date
}

/** The ones that somebody can accept: `asker` is who wants to hand it over. */
const offered = `from handovers
    join forms on forms.id = handovers.form_id
    join users asker on asker.id = asked_by
    join users person on (person.is_email_verified and lower(person.email) = handovers.email) or group_name = any(person.groups)
    left join form_versions on form_versions.form_id = forms.id and number = published_version
  where person.id = $1 and trashed_at is null and not ${isHeld} and ${isPending}`
const whatIsOffered = `slug, coalesce(definition, draft) ->> 'title' as title, asker.name as by, group_name as "group", until`

export async function listHandovers(database: Database, personId: string): Promise<Offered[]> {
  const { rows } = await database.query<Offered>(
    `select ${whatIsOffered} ${offered} order by until, forms.id`,
    [personId],
  )
  return rows
}

export interface OpenedOffer extends Offered {
  byEmail: string | null
  roleAfter: GivenRole | null
  /** The group that has it now, if it is of one. */
  from: string | null
  state: FormState
  submissions: number
  lastSubmissionAt: Date | null
  /** How many can enter now, besides the ones of the groups. */
  people: number
  groups: string[]
  contact: string | null
}

/** What somebody has to know before accepting one. Nothing if nobody offers it that form. */
export async function openHandover(
  database: Database,
  slug: string,
  personId: string,
): Promise<OpenedOffer | undefined> {
  const { rows } = await database.query<OpenedOffer>(
    `select ${whatIsOffered}, case when asker.is_email_verified then asker.email end as "byEmail", role_after as "roleAfter",
      (select name from form_groups where form_id = forms.id and role = 'owner') as "from",
      ${state} as state, coalesce(definition, draft) ->> 'contact' as contact,
      (select count(*)::integer from submissions where form_id = forms.id) as submissions,
      (select max(submitted_at) from submissions where form_id = forms.id) as "lastSubmissionAt",
      (select count(*)::integer from (select from form_members where form_id = forms.id
        union all select from form_invitations where form_id = forms.id) as members) as people,
      array(select name from form_groups where form_id = forms.id order by role desc, name) as groups
    ${offered} and forms.id = (select form_id from form_addresses where slug = $2)`,
    [personId, slug],
  )
  return rows[0]
}

/** From now on it is of who accepts it, or of its group. It returns false if nobody offers it that form. */
export const acceptHandover = (database: Database, slug: string, personId: string, isTold: boolean) =>
  answer(database, slug, personId, async (connection, { formId, group, roleAfter, askerEmail }) => {
    await handOver(connection, formId, group === null ? { personId } : { group }, roleAfter)
    if (isTold && askerEmail)
      await tell(connection, { formId, email: askerEmail, by: personId, about: 'accepted' })
  })

/** Only who has been asked by its address: somebody of a group cannot say no for the others. */
export const declineHandover = (database: Database, slug: string, personId: string, isTold: boolean) =>
  answer(database, slug, personId, async (connection, { formId, group, askerEmail }) => {
    if (group !== null) return false
    await connection.query("update handovers set ended = 'declined' where form_id = $1", [formId])
    if (isTold && askerEmail)
      await tell(connection, { formId, email: askerEmail, by: personId, about: 'declined' })
  })

interface Answered {
  formId: string
  group: string | null
  roleAfter: GivenRole | null
  /** Nothing if nobody has checked it. */
  askerEmail: string | null
}

const answer = (
  database: Database,
  slug: string,
  personId: string,
  act: (connection: Connection, handover: Answered) => Promise<boolean | void>,
): Promise<boolean> =>
  inTransaction(database, async (connection) => {
    const { rows } = await connection.query<Answered>(
      `select forms.id as "formId", group_name as "group", role_after as "roleAfter",
        case when asker.is_email_verified then lower(asker.email) end as "askerEmail"
      ${offered} and forms.id = (select form_id from form_addresses where slug = $2)
      for update of forms, handovers`,
      [personId, slug],
    )
    if (!rows[0]) return false
    // If it is asked again, it is told again.
    await connection.query(
      "delete from access_emails where form_id = $1 and about <> 'added' and (about = 'asked' or send_at is null)",
      [rows[0].formId],
    )
    return (await act(connection, rows[0])) !== false
  })

/** The ones that nobody has answered in time: who asked is told. */
export async function endHandovers(database: Database): Promise<void> {
  await database.query(
    `with ended as (
      update handovers set ended = 'expired' where ended is null and until < now() returning form_id, asked_by
    )
    insert into access_emails (form_id, email, sent_by, about)
    select form_id, lower(email), id, 'expired' from ended join users on id = asked_by where is_email_verified
    on conflict (form_id, email, about) do update set send_at = now(), attempts = 0`,
  )
}

export interface GroupToTake {
  name: string
  people: number
  /** Who asks is in it. */
  isYours: boolean
}

export interface Choices {
  groups: GroupToTake[]
  /** What is read in the form. */
  contact: string | null
}

/** The groups that are known, except the one that has it, and what who receives the form may want to change. */
export async function findChoices(database: Database, formId: string, personId: string): Promise<Choices> {
  const [{ rows: groups }, { rows }] = await Promise.all([
    database.query<GroupToTake>(
      `select known.name, count(users.id)::integer as people, coalesce(bool_or(users.id = $2), false) as "isYours"
      from (
        select unnest(groups) as name from users union select name from form_groups where form_id = $1
      ) known left join users on known.name = any(groups)
      where known.name not in (select name from form_groups where form_id = $1 and role = 'owner')
      group by known.name`,
      [formId, personId],
    ),
    database.query<{ contact: string | null }>(
      `select draft ->> 'contact' as contact from forms where id = $1`,
      [formId],
    ),
  ])
  return { groups, contact: rows[0]!.contact }
}
