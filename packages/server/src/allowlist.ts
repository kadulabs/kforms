import type { Database } from './database.ts'

/** Somebody, or a group, that can answer a form that is not for everybody. */
export interface Allowed {
  id: string
  /** Of the group, or of who has entered with that address. */
  name: string | null
  /** Nothing if it is a group. */
  email: string | null
  /** If nobody has, it may be badly written. */
  hasEntered: boolean
}

/**
 * A condition: whether somebody is in the list of a form. The parameters are what is written in the query for each one.
 * If nobody has checked an address, it may be of another person.
 */
export const isAllowed = (formId: string, personId: string) => `exists (
  select from form_allowlist join users on users.id = ${personId}
  where form_id = ${formId}
    and (group_name = any(groups) or (is_email_verified and form_allowlist.email = lower(users.email)))
)`

export async function mayAnswer(database: Database, formId: string, personId: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from forms where id = $1 and (not is_limited or ${isAllowed('$1', '$2')})`,
    [formId, personId],
  )
  return rowCount === 1
}

/** In no special order. */
export async function listAllowed(database: Database, formId: string): Promise<Allowed[]> {
  const { rows } = await database.query<Allowed>(
    `select form_allowlist.id, coalesce(group_name, person.name) as name, form_allowlist.email,
      case when group_name is null then person.name is not null
        else exists (select from users where group_name = any(groups)) end as "hasEntered"
    from form_allowlist left join lateral (
      select name from users where is_email_verified and lower(users.email) = form_allowlist.email limit 1
    ) person on true
    where form_id = $1`,
    [formId],
  )
  return rows
}

/** The groups of everybody that has entered, except the ones that are already in the list. */
export async function groupsToAllow(database: Database, formId: string): Promise<string[]> {
  const { rows } = await database.query<{ name: string }>(
    `select distinct known as name from users cross join unnest(groups) as known
    where known not in (select group_name from form_allowlist where form_id = $1 and group_name is not null)`,
    [formId],
  )
  return rows.map(({ name }) => name)
}

/** The ones that were already there stay as they are. */
export async function allow(
  database: Database,
  formId: string,
  { emails = [], group }: { emails?: string[]; group?: string },
): Promise<void> {
  await database.query(
    `insert into form_allowlist (form_id, email, group_name)
    select distinct $1::uuid, lower(email), null from unnest($2::text[]) as email
    union all select $1, null, $3::text where $3 is not null
    on conflict do nothing`,
    [formId, emails, group],
  )
}

export async function stopAllowing(database: Database, formId: string, id: string): Promise<void> {
  await database.query('delete from form_allowlist where form_id = $1 and id = $2', [formId, id])
}
