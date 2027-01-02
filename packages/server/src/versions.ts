import type { Form } from '@kaduforms/core'
import type { Database } from './database.ts'
import type { Version } from './publishing.ts'

/** A version of a form, with who published it. */
export interface PastVersion extends Version {
  form: Form
  /** Nothing if nobody is known. */
  by: { name: string; isYou: boolean } | null
  note: string | null
  isOnlyHelp: boolean
}

interface History {
  page: number
  /** From the last one to the first one. */
  versions: PastVersion[]
  /** What the one before all of them said, to know what changed in the last of these. */
  before: Form | undefined
}

/** Some of the versions of a form. They are never removed, so there are as many as the number of the last one. */
export async function readHistory(
  database: Database,
  formId: string,
  { personId, page: asked, pageSize }: { personId: string; page: number; pageSize: number },
): Promise<History & { total: number }> {
  const { rows: found } = await database.query<{ total: number }>(
    'select coalesce(published_version, 0) as total from forms where id = $1',
    [formId],
  )
  const { total } = found[0]!
  const page = Math.min(asked, Math.max(1, Math.ceil(total / pageSize)))
  const last = total - (page - 1) * pageSize
  const { rows } = await database.query<PastVersion>(
    `select number as version, published_at as "publishedAt", definition as form, note, help_of is not null as "isOnlyHelp",
      case when published_by is not null then jsonb_build_object('name', name, 'isYou', published_by = $2) end as by
    from form_versions left join users on users.id = published_by
    where form_id = $1 and number <= $3 and number >= $3 - $4::integer order by number desc`,
    [formId, personId, last, pageSize],
  )
  return { total, page, versions: rows.slice(0, pageSize), before: rows[pageSize]?.form }
}

/** What one of its versions says. Nothing if there is none with that number. */
export async function readVersion(
  database: Database,
  formId: string,
  version: number,
): Promise<(Version & { form: Form }) | undefined> {
  const { rows } = await database.query<Version & { form: Form }>(
    `select number as version, published_at as "publishedAt", definition as form
    from form_versions where form_id = $1 and number = $2`,
    [formId, version],
  )
  return rows[0]
}
