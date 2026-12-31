import { type Form, imagesOf } from '@kforms/core'
import type { Database } from './database.ts'

type ImageType = 'image/jpeg' | 'image/png' | 'image/webp'

/** What is known of a file by what it has inside. */
interface ImageFile {
  type: ImageType
  width: number
  height: number
}

/** In bytes. The browser makes them smaller before sending them. */
export const largestImage = 5_000_000
/** How long one that no form has is kept: who took it away can still think better of it. */
const daysUnused = 7

/** Whether a file is an image that can be in a form. Its name says nothing. A drawing (SVG) can have programs inside. */
export function readImage(content: Buffer): ImageFile | undefined {
  const text = (start: number, end: number) => content.toString('latin1', start, end)
  const [type, size] =
    text(0, 8) === '\x89PNG\r\n\x1a\n' && text(12, 16) === 'IHDR'
      ? (['image/png', sizeOfPng] as const)
      : text(0, 3) === '\xff\xd8\xff'
        ? (['image/jpeg', sizeOfJpeg] as const)
        : text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP'
          ? (['image/webp', sizeOfWebp] as const)
          : []
  if (!type) return undefined
  try {
    const [width, height] = size(content)
    return width > 0 && height > 0 ? { type, width, height } : undefined
  } catch {
    // It ends before saying it.
    return undefined
  }
}

type Size = [width: number, height: number]

const sizeOfPng = (content: Buffer): Size => [content.readUInt32BE(16), content.readUInt32BE(20)]

/** It is in pieces: the one of the size goes after others that say with what it was made. */
function sizeOfJpeg(content: Buffer): Size {
  for (let place = 2; ;) {
    if (content.readUInt8(place) !== 0xff) throw new RangeError('It is not a piece')
    const kind = content.readUInt8(place + 1)
    // Some have before them as many of these as they want.
    if (kind === 0xff) {
      place++
      continue
    }
    const isSize = kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)
    if (isSize) return [content.readUInt16BE(place + 7), content.readUInt16BE(place + 5)]
    place += 2 + content.readUInt16BE(place + 2)
  }
}

/** There are three kinds, and each one says it in its own way. */
function sizeOfWebp(content: Buffer): Size {
  const kind = content.toString('latin1', 12, 16)
  if (kind === 'VP8X') return [content.readUIntLE(24, 3) + 1, content.readUIntLE(27, 3) + 1]
  if (kind === 'VP8 ') return [content.readUInt16LE(26) & 0x3fff, content.readUInt16LE(28) & 0x3fff]
  if (kind !== 'VP8L') throw new RangeError('It is not known')
  const both = content.readUInt32LE(21)
  return [(both & 0x3fff) + 1, ((both >>> 14) & 0x3fff) + 1]
}

/** It returns its fingerprint. */
export async function keepImage(database: Database, { type }: ImageFile, content: Buffer): Promise<string> {
  const { rows } = await database.query<{ sha256: string }>(
    `insert into images (type, content) values ($1, $2)
    on conflict (sha256) do update set used_at = now() returning sha256`,
    [type, content],
  )
  return rows[0]!.sha256
}

export async function findImage(
  database: Database,
  sha256: string,
): Promise<{ type: ImageType; content: Buffer } | undefined> {
  const { rows } = await database.query<{ type: ImageType; content: Buffer }>(
    'select type, content from images where sha256 = $1',
    [sha256],
  )
  return rows[0]
}

/** Whether all the ones of a form are here. From now on they are needed. */
export async function hasImages(database: Database, form: Form): Promise<boolean> {
  const needed = new Set(imagesOf(form).map(({ image }) => image.sha256))
  if (needed.size === 0) return true
  const { rows } = await database.query<{ found: number }>(
    `with needed as (
      update images set used_at = now() where sha256 = any($1) and used_at < now() - interval '1 day'
    )
    select count(*)::integer as found from images where sha256 = any($1)`,
    [[...needed]],
  )
  return rows[0]!.found === needed.size
}

/** The ones that no form has, neither now nor in what it published before. */
export async function removeUnused(database: Database): Promise<void> {
  const isOld = `used_at < now() - interval '${daysUnused} days'`
  // To look inside all the forms takes a while, and almost always there is no reason to do it.
  const { rowCount } = await database.query(`select from images where ${isOld} limit 1`)
  if (rowCount === 0) return
  await database.query(
    `with used as (
      select jsonb_path_query(draft, '$.**.image.sha256') #>> '{}' as sha256 from forms
      union select jsonb_path_query(definition, '$.**.image.sha256') #>> '{}' from form_versions
    ), needed as (
      update images set used_at = now() where ${isOld} and sha256 in (select sha256 from used)
    )
    delete from images where ${isOld} and sha256 not in (select sha256 from used)`,
  )
}
