import type { Database } from './database.ts'

/** Somebody, or a group, that can answer a form that is not for everybody, or put its forms in a section. */
export interface Allowed {
  id: string
  /** Of the group, or of who has entered with that address. */
  name: string | null
  /** Nothing if it is a group. */
  email: string | null
  /** If nobody has, it may be badly written. */
  hasEntered: boolean
}

/** What each list is of: the name of its table, and of the column that says it. */
const lists = {
  form: { table: 'form_allowlist', of: 'form_id' },
  section: { table: 'section_allowlist', of: 'section_id' },
} as const
type Kind = keyof typeof lists

/**
 * A condition: whether somebody is in a list. The parameters are what is written in the query for each one. If nobody has
 * checked an address, it may be of another person.
 */
export const isInList = (kind: Kind, id: string, personId: string) => `exists (
  select from ${lists[kind].table} as list join users on users.id = ${personId}
  where list.${lists[kind].of} = ${id}
    and (group_name = any(groups) or (is_email_verified and list.email = lower(users.email)))
)`
/** Whether somebody can answer a form that is not for everybody. */
export const isAllowed = (formId: string, personId: string) => isInList('form', formId, personId)

export async function mayAnswer(database: Database, formId: string, personId: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from forms where id = $1 and (not is_limited or ${isAllowed('$1', '$2')})`,
    [formId, personId],
  )
  return rowCount === 1
}

/** In no special order. */
export async function listAllowed(database: Database, id: string, kind: Kind = 'form'): Promise<Allowed[]> {
  const { table, of } = lists[kind]
  const { rows } = await database.query<Allowed>(
    `select list.id, coalesce(group_name, person.name) as name, list.email,
      case when group_name is null then person.name is not null
        else exists (select from users where group_name = any(groups)) end as "hasEntered"
    from ${table} as list left join lateral (
      select name from users where is_email_verified and lower(users.email) = list.email limit 1
    ) person on true
    where ${of} = $1`,
    [id],
  )
  return rows
}

/** The groups of everybody that has entered, except the ones that are already in the list. */
export async function groupsToAllow(database: Database, id: string, kind: Kind = 'form'): Promise<string[]> {
  const { table, of } = lists[kind]
  const { rows } = await database.query<{ name: string }>(
    `select distinct known as name from users cross join unnest(groups) as known
    where known not in (select group_name from ${table} where ${of} = $1 and group_name is not null)`,
    [id],
  )
  return rows.map(({ name }) => name)
}

/** The ones that were already there stay as they are. */
export async function allow(
  database: Database,
  id: string,
  { emails = [], group }: { emails?: string[]; group?: string },
  kind: Kind = 'form',
): Promise<void> {
  const { table, of } = lists[kind]
  await database.query(
    `insert into ${table} (${of}, email, group_name)
    select distinct $1::uuid, lower(email), null from unnest($2::text[]) as email
    union all select $1, null, $3::text where $3 is not null
    on conflict do nothing`,
    [id, emails, group],
  )
}

export async function stopAllowing(
  database: Database,
  id: string,
  allowedId: string,
  kind: Kind = 'form',
): Promise<void> {
  const { table, of } = lists[kind]
  await database.query(`delete from ${table} where ${of} = $1 and id = $2`, [id, allowedId])
}
