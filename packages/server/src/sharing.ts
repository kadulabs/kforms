import type { GivenRole, Joined, MemberLink, MemberRole, Part, Remaining, Role } from '@kaduforms/api'
import { mostAccessEmails, takeEmails } from './asked-emails.ts'
import { newCode } from './codes.ts'
import { type Connection, type Database, inTransaction } from './database.ts'

/** Somebody that can enter in a form, or a group. */
export interface Member {
  id: string
  /** Of a group, its own one. Nothing if it has not entered yet: only its address is known. */
  name: string | null
  /** Nothing if it is a group. */
  email: string | null
  /** How many of a group have entered. */
  people: number | null
  role: Role
  /** Which submissions it sees, if it does not see all of them. */
  part: Part | null
  /** It is in the list because it opened the link. */
  isByLink: boolean
  /** It is who asks, or it is in that group. */
  isYou: boolean
  /** Whether it receives an email with each submission. Nothing if it cannot: its address has not been checked. */
  isNotified: boolean | null
}

/** First whose it is, then the people, the groups, and at the end the ones that have not entered yet. */
export async function listMembers(database: Database, formId: string, personId: string): Promise<Member[]> {
  const { rows } = await database.query<Member>(
    `select id, name, email, people, role, part, "isByLink", "isYou", "isNotified" from (
      select 1 as place, id, name, email, null::integer as people, role, part, is_by_link as "isByLink", id = $2 as "isYou",
        case when is_email_verified and role > 'summary' then notices.user_id is not null end as "isNotified"
      from form_members join users on users.id = user_id left join notices using (form_id, user_id)
      where form_id = $1
      union all
      select 2, form_groups.id, form_groups.name, null, count(users.id)::integer, role, part, false,
        coalesce(bool_or(users.id = $2), false), null
      from form_groups left join users on form_groups.name = any(groups)
      where form_id = $1 group by form_groups.id
      union all
      select 3, id, null, email, null, role, part, false, false, null from form_invitations where form_id = $1
    ) members
    order by role = 'owner' desc, place, name, email`,
    [formId, personId],
  )
  return rows
}

/** What somebody can do. Which submissions it sees, only if it does not see all of them. */
export interface Given {
  role: MemberRole
  part?: Part | undefined
}
const partOf = ({ role, part }: Given) => (role === 'partial' ? JSON.stringify(part) : null)

interface Access extends Given {
  /** Who gives it. */
  by: string
  /** Whether it is told by email. */
  isTold: boolean
}

/**
 * With who has that address. If nobody has entered with it, as soon as somebody does. If it could already enter, what it can do
 * changes, and it is not told again. It returns false if too many people have been told today: then nothing changes.
 */
export async function share(
  database: Database,
  formId: string,
  email: string,
  { by, isTold, ...given }: Access,
): Promise<boolean> {
  await forgetTold(database)
  return inTransaction(database, async (connection) => {
    const known = await connection.query(
      `select from form_members join users on users.id = user_id
      where form_id = $1 and lower(email) = lower($2) and is_email_verified
      union all select from form_invitations where form_id = $1 and email = lower($2)`,
      [formId, email],
    )
    const isNew = known.rowCount === 0
    if (isTold && isNew && !(await tellOfAccess(connection, { formId, email, by, about: 'added' })))
      return false
    await connection.query(
      `with person as (
        select id from users where lower(email) = lower($2) and is_email_verified
      ), member as (
        insert into form_members (form_id, user_id, role, part) select $1, id, $3::form_role, $4::jsonb from person
        on conflict (form_id, user_id) do update set role = excluded.role, part = excluded.part where form_members.role <> 'owner'
      )
      insert into form_invitations (form_id, email, role, part)
      select $1, lower($2), $3::form_role, $4::jsonb where not exists (select from person)
      on conflict (form_id, email) do update set role = excluded.role, part = excluded.part`,
      [formId, email, given.role, partOf(given)],
    )
    return true
  })
}

interface ToTell {
  formId: string
  email: string
  by: string
  about: 'added' | 'asked' | 'accepted' | 'declined'
}

/**
 * The same person is not told the same again until a day later. It returns false if who does it has told too many people today.
 */
export async function tellOfAccess(
  connection: Connection,
  { formId, email, by, about }: ToTell,
): Promise<boolean> {
  const told = await connection.query(
    'select from access_emails where form_id = $1 and email = lower($2) and about = $3',
    [formId, email, about],
  )
  const asked = { personId: by, isAccess: true, most: mostAccessEmails }
  if (told.rowCount === 0 && !(await takeEmails(connection, 1, asked))) return false
  await connection.query(
    `insert into access_emails (form_id, email, sent_by, about) values ($1, lower($2), $3, $4)
    on conflict (form_id, email, about) do update set sent_by = excluded.sent_by`,
    [formId, email, by, about],
  )
  return true
}

/** Who was told more than a day ago: if it is taken out and put back, it is told again. */
export async function forgetTold(database: Database): Promise<void> {
  await database.query(
    "delete from access_emails where created_at < now() - interval '1 day' and send_at is null",
  )
}

/** With everybody that is in a group, also the ones that enter later. */
export async function shareWithGroup(
  database: Database,
  formId: string,
  name: string,
  given: Given,
): Promise<void> {
  await database.query(
    `insert into form_groups (form_id, name, role, part) values ($1, $2, $3, $4)
    on conflict (form_id, name) do update set role = excluded.role, part = excluded.part where form_groups.role <> 'owner'`,
    [formId, name, given.role, partOf(given)],
  )
}

/** By its identifier in the list, also if it has entered since the list was read. Whose it is can always do everything. */
export async function changeRole(
  database: Database,
  formId: string,
  id: string,
  given: Given,
): Promise<void> {
  await database.query(
    `with members as (
      update form_members set role = $3, part = $4 where form_id = $1 and $2 in (user_id, invitation_id) and role <> 'owner'
    ), groups as (
      update form_groups set role = $3, part = $4 where form_id = $1 and id = $2 and role <> 'owner'
    )
    update form_invitations set role = $3, part = $4 where form_id = $1 and id = $2`,
    [formId, id, given.role, partOf(given)],
  )
}

/** The same way. It returns how it still can enter. */
export async function stopSharing(database: Database, formId: string, id: string): Promise<Remaining> {
  const { rows } = await database.query<Remaining>(
    `with members as (
      delete from form_members where form_id = $1 and $2 in (user_id, invitation_id) and role <> 'owner'
      returning user_id
    ), removed_group as (
      delete from form_groups where form_id = $1 and id = $2 and role <> 'owner'
    ), invitations as (
      delete from form_invitations where form_id = $1 and id = $2
    ), visits as (
      delete from form_visits where form_id = $1 and user_id = $2
    )
    select everyone_role is not null as "isForEveryone", array(
      select form_groups.name from members
        join users on users.id = user_id join form_groups on form_id = $1 and form_groups.name = any(users.groups)
      order by form_groups.name
    ) as groups
    from forms where id = $1`,
    [formId, id],
  )
  return rows[0]!
}

export interface Openness {
  /** What whoever signs in can do. Nothing: only who is in the list can enter. */
  everyone: GivenRole | null
  link: MemberLink | null
}

/** How somebody that is not in the list can enter. */
export async function howOpen(database: Database, formId: string): Promise<Openness> {
  const { rows } = await database.query<Openness>(
    `select everyone_role as everyone,
      case when member_code is not null then json_build_object('code', member_code, 'role', member_code_role) end as link
    from forms where id = $1`,
    [formId],
  )
  return rows[0]!
}

/** Whoever signs in, or again only who is in the list. */
export async function shareWithEveryone(
  database: Database,
  formId: string,
  role: GivenRole | undefined,
): Promise<void> {
  await database.query(
    `with forgotten as (delete from form_visits where form_id = $1 and $2::form_role is null)
    update forms set everyone_role = $2 where id = $1`,
    [formId, role],
  )
}

/** There is only one at the same time, always for the same. To change it, it is cancelled. */
export async function createMemberLink(database: Database, formId: string, role: GivenRole): Promise<void> {
  await database.query(
    'update forms set member_code = $2, member_code_role = $3 where id = $1 and member_code is null',
    [formId, newCode(), role],
  )
}

/** For ever. Who had already entered with it stays in the list. */
export async function cancelMemberLink(database: Database, formId: string): Promise<void> {
  await database.query('update forms set member_code = null, member_code_role = null where id = $1', [formId])
}

/** Who opens the link of a form stays in its list. Nothing if there is no such link, or not any more. */
export async function join(database: Database, code: string, personId: string): Promise<Joined | undefined> {
  const { rows } = await database.query<Joined>(
    `with form as (
      select forms.id, slug, member_code_role as given, published_version is not null as "isPublished",
        coalesce(definition, draft) ->> 'title' as title
      from forms left join form_versions on form_id = forms.id and number = published_version
      where member_code = upper($1) and trashed_at is null
    ), member as (
      insert into form_members (form_id, user_id, role, is_by_link) select id, $2, given, true from form
      -- What the link gives is always all of them.
      on conflict (form_id, user_id) do update set role = greatest(form_members.role, excluded.role), part = null
    )
    select slug, title, "isPublished",
      greatest(given, (select role from form_access where form_id = form.id and user_id = $2)) as role
    from form`,
    [code, personId],
  )
  return rows[0]
}

/** The groups of everybody that has entered, except the ones that are already in the list. */
export async function groupsToAdd(database: Database, formId: string): Promise<string[]> {
  const { rows } = await database.query<{ name: string }>(
    `select distinct known as name from users cross join unnest(groups) as known
    where known not in (select name from form_groups where form_id = $1)`,
    [formId],
  )
  return rows.map(({ name }) => name)
}

/** What was waiting for somebody that has just entered, with an address that has been checked. */
export async function acceptInvitations(database: Database, userId: string, email: string): Promise<void> {
  await database.query(
    `with accepted as (delete from form_invitations where email = lower($2) returning id, form_id, role, part)
    insert into form_members (form_id, user_id, role, part, invitation_id) select form_id, $1, role, part, id from accepted
    on conflict (form_id, user_id) do update set role = excluded.role, part = excluded.part where excluded.role > form_members.role`,
    [userId, email],
  )
}
