import type { Database } from './database.ts'

type LogoType = 'image/svg+xml' | 'image/png'

/** What is known of a file by what it has inside. */
export interface LogoFile {
  type: LogoType
  /** How many times it is as wide as high. */
  ratio: number
}

export interface Logo {
  address: string
  ratio: number
  isOnDark: boolean
}

export const largestLogo = 500_000

const pngStart = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** Whether a file can be the logo, or why not. Its name says nothing. */
export function readLogo(content: Buffer): LogoFile | 'too_big' | 'other_format' | 'without_size' {
  if (content.length > largestLogo) return 'too_big'
  const isPng = content.subarray(0, 8).equals(pngStart) && content.length > 24
  const root = isPng ? undefined : rootOfSvg(content.toString('utf8'))
  if (!isPng && !root) return 'other_format'
  const [width, height] = root ? sizeOfSvg(root) : [content.readUInt32BE(16), content.readUInt32BE(20)]
  if (!width || !height) return 'without_size'
  return { type: isPng ? 'image/png' : 'image/svg+xml', ratio: width / height }
}

/** Its first tag. Without a namespace, a browser does not draw it as an image. */
function rootOfSvg(text: string): string | undefined {
  const drawing = text.replace(/^\uFEFF/, '').replace(/<!--.*?-->/gs, '')
  if (!/^\s*<(\?xml|!doctype\s+svg|svg)\b/i.test(drawing)) return undefined
  const root = /<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/.exec(drawing)?.[0]
  return root && attribute(root, 'xmlns') ? root : undefined
}
const attribute = (tag: string, name: string) =>
  new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag)?.slice(1).join('')

/** As a browser does it: with its width and its height, or with the shape of what it shows. */
function sizeOfSvg(root: string): number[] {
  const own = ['width', 'height'].map((name) =>
    Number(/^\s*([\d.]+)(px|pt|pc|mm|cm|in)?\s*$/.exec(attribute(root, name) ?? '')?.[1]),
  )
  if (own.every((length) => length > 0)) return own
  return (attribute(root, 'viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .slice(2, 4)
}

export async function keepLogo(
  database: Database,
  { type, ratio }: LogoFile,
  content: Buffer,
  isOnDark: boolean,
): Promise<void> {
  await database.query(
    `insert into logo (type, content, ratio, is_on_dark) values ($1, $2, $3, $4)
    on conflict (is_only) do update
    set type = excluded.type, content = excluded.content, ratio = excluded.ratio, is_on_dark = excluded.is_on_dark`,
    [type, content, ratio, isOnDark],
  )
}

export async function removeLogo(database: Database): Promise<void> {
  await database.query('delete from logo')
}

export async function findLogo(database: Database): Promise<Logo | undefined> {
  const { rows } = await database.query<Logo>(
    `select '/brand/logo/' || hash as address, ratio, is_on_dark as "isOnDark" from logo`,
  )
  return rows[0]
}

/** What is in one of those addresses. Nothing if there is another one now. */
export async function contentOfLogo(
  database: Database,
  hash: string,
): Promise<{ type: LogoType; content: Buffer } | undefined> {
  const { rows } = await database.query<{ type: LogoType; content: Buffer }>(
    'select type, content from logo where hash = $1',
    [hash],
  )
  return rows[0]
}
