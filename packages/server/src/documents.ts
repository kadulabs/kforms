import type { Scan } from './antivirus.ts'
import type { Database } from './database.ts'

/** What a form gives to download. Who writes it sends it, and anybody can have it. */
type NotKept = { refused: 'infected'; virus: string } | { refused: 'not_scanned'; error: unknown }

/** It returns its fingerprint. Without `scan`, nobody looks at it: only in a trial. */
export async function keepDocument(
  database: Database,
  content: Buffer,
  scan?: Scan,
): Promise<{ sha256: string } | NotKept> {
  let virus: string | undefined
  try {
    virus = await scan?.(whole(content))
  } catch (error) {
    return { refused: 'not_scanned', error }
  }
  if (virus) return { refused: 'infected', virus }
  const { rows } = await database.query<{ sha256: string }>(
    `insert into form_documents (content) values ($1)
    on conflict (sha256) do update set used_at = now() returning sha256`,
    [content],
  )
  return rows[0]!
}

async function* whole(content: Buffer) {
  yield content
}

export async function findDocument(database: Database, sha256: string): Promise<Buffer | undefined> {
  const { rows } = await database.query<{ content: Buffer }>(
    'select content from form_documents where sha256 = $1',
    [sha256],
  )
  return rows[0]?.content
}
