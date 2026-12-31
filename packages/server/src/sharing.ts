import type { GivenRole, Role } from '@kforms/api'
import type { Database } from './database.ts'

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
  /** It is who asks, or it is in that group. */
  isYou: boolean
  /** Whether it receives an email with each submission. Nothing if it cannot: its address has not been checked. */
  isNotified: boolean | null
}

/** First who created it, then the people, the groups, and at the end the ones that have not entered yet. */
export async function listMembers(database: Database, formId: string, personId: string): Promise<Member[]> {
  const { rows } = await database.query<Member>(
    `select id, name, email, people, role, "isYou", "isNotified" from (
      select 1 as place, id, name, email, null::integer as people, role, id = $2 as "isYou",
        case when is_email_verified then notices.user_id is not null end as "isNotified"
      from form_members join users on users.id = user_id left join notices using (form_id, user_id)
      where form_id = $1
      union all
      select 2, form_groups.id, form_groups.name, null, count(users.id)::integer, role,
        coalesce(bool_or(users.id = $2), false), null
      from form_groups left join users on form_groups.name = any(groups)
      where form_id = $1 group by form_groups.id
      union all
      select 3, id, null, email, null, role, false, null from form_invitations where form_id = $1
    ) members
    order by role = 'owner' desc, place, name, email`,
    [formId, personId],
  )
  return rows
}

/** The most people that somebody can tell in a day that they can enter. */
export const mostAccessEmails = 100

interface Access {
  role: GivenRole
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
  { role, by, isTold }: Access,
): Promise<boolean> {
  await forgetTold(database)
  const { rows } = await database.query<{ isRefused: boolean }>(
    `with person as (
        select id from users where lower(email) = lower($2) and is_email_verified
      ), known as (
        select from form_members where form_id = $1 and user_id in (select id from person)
        union all select from form_invitations where form_id = $1 and email = lower($2)
      ), told as (
        insert into access_emails (form_id, email, sent_by) select $1, lower($2), $4
        where $5 and not exists (select from known)
          and (select count(*) from access_emails where sent_by = $4 and created_at > now() - interval '1 day') < $6
        -- It was taken out just now, and it has already been told.
        on conflict (form_id, email) do update set sent_by = excluded.sent_by returning id
      ), refused as (
        select $5 and not exists (select from known) and not exists (select from told) as "isRefused"
      ), member as (
        insert into form_members (form_id, user_id, role)
        select $1, id, $3::form_role from person, refused where not "isRefused"
        on conflict (form_id, user_id) do update set role = excluded.role where form_members.role <> 'owner'
      ), invitation as (
        insert into form_invitations (form_id, email, role)
        select $1, lower($2), $3::form_role from refused where not "isRefused" and not exists (select from person)
        on conflict (form_id, email) do update set role = excluded.role
      )
    select "isRefused" from refused`,
    [formId, email, role, by, isTold, mostAccessEmails],
  )
  return !rows[0]!.isRefused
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
  role: GivenRole,
): Promise<void> {
  await database.query(
    `insert into form_groups (form_id, name, role) values ($1, $2, $3)
    on conflict (form_id, name) do update set role = excluded.role`,
    [formId, name, role],
  )
}

/** By its identifier in the list, also if it has entered since the list was read. Who created it can always do everything. */
export async function changeRole(
  database: Database,
  formId: string,
  id: string,
  role: GivenRole,
): Promise<void> {
  await database.query(
    `with members as (
      update form_members set role = $3 where form_id = $1 and $2 in (user_id, invitation_id) and role <> 'owner'
    ), groups as (
      update form_groups set role = $3 where form_id = $1 and id = $2
    )
    update form_invitations set role = $3 where form_id = $1 and id = $2`,
    [formId, id, role],
  )
}

/** The same way. It returns the groups with which it still can enter. */
export async function stopSharing(database: Database, formId: string, id: string): Promise<string[]> {
  const { rows } = await database.query<{ name: string }>(
    `with members as (
      delete from form_members where form_id = $1 and $2 in (user_id, invitation_id) and role <> 'owner'
      returning user_id
    ), removed_group as (
      delete from form_groups where form_id = $1 and id = $2
    ), invitations as (
      delete from form_invitations where form_id = $1 and id = $2
    )
    select form_groups.name from members
      join users on users.id = user_id join form_groups on form_id = $1 and form_groups.name = any(groups)
    order by form_groups.name`,
    [formId, id],
  )
  return rows.map(({ name }) => name)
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
    `with accepted as (delete from form_invitations where email = lower($2) returning id, form_id, role)
    insert into form_members (form_id, user_id, role, invitation_id) select form_id, $1, role, id from accepted
    on conflict (form_id, user_id) do update set role = greatest(form_members.role, excluded.role)`,
    [userId, email],
  )
}
