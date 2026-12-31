import type { Database } from './database.ts'

/** Somebody that can see the submissions of a form. */
export interface Member {
  id: string
  /** Nothing if it has not entered yet: only its address is known. */
  name: string | null
  email: string
  role: 'owner' | 'viewer' | 'invited'
  /** Whether it receives an email with each submission. Nothing if it cannot: its address has not been checked. */
  isNotified: boolean | null
}

/** First who created it, and at the end the ones that have not entered yet. */
export async function listMembers(database: Database, formId: string): Promise<Member[]> {
  const { rows } = await database.query<Member>(
    `select * from (
      select id, name, email, role, case when is_email_verified then notices.user_id is not null end as "isNotified"
      from form_members join users on users.id = user_id left join notices using (form_id, user_id)
      where form_id = $1
      union all
      select id, null, email, 'invited', null from form_invitations where form_id = $1
    ) members
    order by role = 'owner' desc, role = 'viewer' desc, name, email`,
    [formId],
  )
  return rows
}

/** With who has that address. If nobody has entered with it, as soon as somebody does. */
export async function share(database: Database, formId: string, email: string): Promise<void> {
  const { rowCount } = await database.query(
    'select from users where lower(email) = lower($1) and is_email_verified',
    [email],
  )
  if (rowCount)
    await database.query(
      `insert into form_members (form_id, user_id, role)
      select $1, id, 'viewer' from users where lower(email) = lower($2) and is_email_verified
      on conflict do nothing`,
      [formId, email],
    )
  else
    await database.query(
      'insert into form_invitations (form_id, email) values ($1, lower($2)) on conflict do nothing',
      [formId, email],
    )
}

/** By its identifier in the list, also if it has entered since the list was read. Who created it always stays. */
export async function stopSharing(database: Database, formId: string, id: string): Promise<void> {
  await database.query(
    `delete from form_members where form_id = $1 and $2 in (user_id, invitation_id) and role = 'viewer'`,
    [formId, id],
  )
  await database.query('delete from form_invitations where form_id = $1 and id = $2', [formId, id])
}

/** What was waiting for somebody that has just entered, with an address that has been checked. */
export async function acceptInvitations(database: Database, userId: string, email: string): Promise<void> {
  await database.query(
    `with accepted as (delete from form_invitations where email = lower($2) returning id, form_id)
    insert into form_members (form_id, user_id, role, invitation_id) select form_id, $1, 'viewer', id from accepted
    on conflict do nothing`,
    [userId, email],
  )
}
