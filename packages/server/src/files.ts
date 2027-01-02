import { crc32 } from 'node:zlib'
import {
  type Answers,
  type Form,
  isFileId,
  type Question,
  questionsOf,
  seenWith,
  type SentFile,
} from '@kaduforms/core'
import type { Scan } from './antivirus.ts'
import type { Connection, Database } from './database.ts'

export interface Attachments {
  /** The most that each file can have, in megabytes, whatever its question says. */
  limit: number
  /** Without it, the files are not scanned: only in a trial. */
  scan?: Scan | undefined
}

/** How long a file waits for its answers. */
const daysWaiting = 7
const pieceSize = 1 << 20

type Arrived = SentFile & {
  /** If it has not been sent before, it goes. */
  until: Date
}
type NotKept =
  | { refused: 'too_heavy' | 'empty_file' }
  | { refused: 'infected'; virus: string }
  /** It is not known whether it has a virus. */
  | { refused: 'not_scanned'; error: unknown }

/** Keep a file while it arrives. If something goes wrong, nothing of it is left. */
export async function receiveFile(
  database: Database,
  content: AsyncIterable<Buffer>,
  { formId, name, largest, scan }: { formId: string; name: string; largest: number; scan?: Scan | undefined },
): Promise<Arrived | NotKept> {
  const { rows } = await database.query<{ id: string; until: Date }>(
    `insert into files (form_id, name) values ($1, $2)
    returning id, arrived_at + interval '${daysWaiting} days' as until`,
    [formId, name],
  )
  const { id, until } = rows[0]!
  let isKept = false
  try {
    let [size, place, crc] = [0, 0, 0]
    for await (const piece of inPieces(content)) {
      size += piece.length
      crc = crc32(piece, crc)
      if (size > largest) return { refused: 'too_heavy' }
      await database.query('insert into file_pieces (file_id, place, content) values ($1, $2, $3)', [
        id,
        place++,
        piece,
      ])
    }
    if (size === 0) return { refused: 'empty_file' }
    // From here, and not while it arrives: a slow connection would keep the antivirus waiting.
    let virus: string | undefined
    try {
      virus = await scan?.(contentOf(database, id))
    } catch (error) {
      return { refused: 'not_scanned', error }
    }
    if (virus) return { refused: 'infected', virus }
    await database.query('update files set size = $2, crc = $3 where id = $1', [id, size, crc])
    isKept = true
    return { id, name, size, until }
  } finally {
    if (!isKept) await database.query('delete from files where id = $1', [id])
  }
}

async function* inPieces(content: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
  let waiting: Buffer = Buffer.alloc(0)
  for await (const part of content) {
    waiting = Buffer.concat([waiting, part])
    for (; waiting.length >= pieceSize; waiting = waiting.subarray(pieceSize))
      yield waiting.subarray(0, pieceSize)
  }
  if (waiting.length > 0) yield waiting
}

/** What it has inside, piece by piece. */
export async function* contentOf(database: Database, id: string): AsyncGenerator<Buffer> {
  for (let place = 0; ; place++) {
    const { rows } = await database.query<{ content: Buffer }>(
      'select content from file_pieces where file_id = $1 and place = $2',
      [id, place],
    )
    if (!rows[0]) return
    yield rows[0].content
  }
}

/** The name that a file has here: without what no system can have in it, or what makes it look like another. */
export function nameOf(name: string): string {
  const clean = name.normalize('NFC').replaceAll(/\p{C}/gu, '').replaceAll(/[/\\]/g, '-').trim()
  const [, start = clean, ending = ''] = /^(.+?)(\.[^.]{1,10})?$/su.exec(clean) ?? []
  return [...start].slice(0, 120).join('') + ending || 'fichero'
}

/** One that was sent in a submission. Nothing if it is of another one. */
export async function findFile(
  database: Database,
  id: string,
  of: { submission: string; formId: string } | { submission: string; personId: string },
): Promise<SentFile | undefined> {
  const [column, owner] = 'formId' in of ? ['form_id', of.formId] : ['person_id', of.personId]
  const { rows } = await database.query<SentFile>(
    `select files.id, name, size from files join submissions on submissions.id = submission_id
    where files.id = $1 and submissions.number = $2 and submissions.${column} = $3`,
    [id, of.submission, owner],
  )
  return rows[0]
}

/** Of all the ones that a form has received, or that somebody has sent with its name. It says whether a file is whole. */
export async function crcsOf(
  database: Database,
  { formId, personId }: { formId?: string; personId?: string },
): Promise<Map<string, number>> {
  const { rows } = await database.query<{ id: string; crc: string }>(
    `select files.id, crc from files join submissions on submissions.id = submission_id
      where ${formId ? 'files.form_id' : 'person_id'} = $1`,
    [formId ?? personId],
  )
  return new Map(rows.map(({ id, crc }) => [id, Number(crc)]))
}

/** What the files that somebody has sent with its name take up. */
export async function sizeOfSent(database: Database, personId: string): Promise<number> {
  const { rows } = await database.query<{ size: string | null }>(
    'select sum(size) as size from files join submissions on submissions.id = submission_id where person_id = $1',
    [personId],
  )
  return Number(rows[0]!.size)
}

/** Its person has thought better of it. One that was sent is not touched. */
export async function forgetFile(database: Database, id: string): Promise<void> {
  await database.query('delete from files where id = $1 and submission_id is null and email_id is null', [id])
}

/** The ones that nobody has sent. */
export async function removeUnsent(database: Database): Promise<void> {
  await database.query(
    `delete from files where submission_id is null and email_id is null and arrived_at < now() - interval '${daysWaiting} days'`,
  )
}

const filesIn = (form: Form) => questionsOf(form.pages).filter(({ type }) => type === 'file')
const idOf = (value: unknown): unknown => Object(value).id

/** The identifiers of all the files of some answers. */
export const idsIn = (form: Form, answers: Answers): string[] =>
  filesIn(form).flatMap(({ id }) => ((answers[id] ?? []) as SentFile[]).map(idOf) as string[])

/**
 * The same answers, with the files as they are here: what the browser says of them is not to be trusted. The ones that cannot be
 * sent are left out: they are of somebody else, or there was too long since they arrived.
 */
export async function withFiles(
  database: Connection,
  form: Form,
  answers: Record<string, unknown>,
  /** Where they can already be: if it was sent before without knowing it, or to change it. */
  submission: { formId: string; key?: string; id?: string },
): Promise<{ answers: Record<string, unknown>; areAll: boolean }> {
  const asked = filesIn(seenWith(form, answers)).filter(({ id }) => Array.isArray(answers[id]))
  const listOf = ({ id }: Question) => answers[id] as unknown[]
  const ids = asked.flatMap(listOf).map(idOf).filter(isFileId)
  if (ids.length === 0) return { answers, areAll: true }
  const { rows } = await database.query<SentFile>(
    `select files.id, name, size from files left join submissions on submissions.id = submission_id
    where files.id = any($1) and files.form_id = $2 and size is not null
      and (submission_id is null or submissions.key = $3 or submissions.id = $4)`,
    [ids, submission.formId, submission.key, submission.id],
  )
  const found = new Map(rows.map((file) => [file.id, file]))
  const here = asked.map(
    (question) =>
      [question.id, listOf(question).flatMap((each) => found.get(idOf(each) as string) ?? [])] as const,
  )
  return {
    answers: { ...answers, ...Object.fromEntries(here) },
    areAll: here.every(([id, files]) => files.length === (answers[id] as unknown[]).length),
  }
}
