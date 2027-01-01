import { Type } from 'typebox'
import { guide, keyed } from './answer-key.ts'
import { sum } from './summary.ts'
import { defineType, type Problem, questionSchema } from './type.ts'

/** What each kind of file is, by the end of its name: before it is sent, nothing else is known of it. */
const endings = {
  pdf: ['pdf'],
  document: ['doc', 'docx', 'odt', 'rtf', 'txt'],
  sheet: ['xls', 'xlsx', 'ods', 'csv'],
  slides: ['ppt', 'pptx', 'odp'],
  image: ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp', 'gif'],
  audio: ['mp3', 'm4a', 'wav', 'ogg', 'oga', 'opus', 'aac', 'flac'],
  video: ['mp4', 'mov', 'm4v', 'webm', 'mkv', 'avi'],
  archive: ['zip', '7z', 'rar', 'tar', 'gz', 'tgz'],
}
export type FileKind = keyof typeof endings
export const fileKinds = Object.keys(endings) as FileKind[]

/** Opening one is enough to run or install something. They are never accepted, not even if any kind of file is. */
const programs = new Set(
  (
    'exe com scr pif cpl msi msix msp appx bat cmd ps1 psm1 vb vbs vbe js jse ws wsf wsh hta sct jar lnk url reg ' +
    'dll sys drv ocx chm hlp inf gadget application apk app dmg pkg deb rpm iso img vhd vhdx'
  ).split(' '),
)

/** In megabytes, of a million each: it is how a person sees them. */
export const largestSize = 100
export const mostFiles = 10
const usual = { maxFiles: 1, maxSize: 10 }

/** A file that is already in the server. */
export interface SentFile {
  id: string
  name: string
  /** In bytes. */
  size: number
}

export const file = defineType({
  isOfSomebody: true,
  schema: questionSchema('file', {
    /** Without it, or without any, it can be anything that is not a program. */
    kinds: Type.Optional(
      Type.Array(
        Type.String({
          pattern: `^(${fileKinds.join('|')})$`,
        }),
      ),
    ),
    maxFiles: Type.Optional(Type.Integer({ minimum: 1, maximum: mostFiles })),
    maxSize: Type.Optional(Type.Integer({ minimum: 1, maximum: largestSize })),
    ...keyed(guide),
  }),
  kind: 'file',
  start: () => ({ kinds: ['pdf', 'image'] }),
  read(value, question) {
    if (!Array.isArray(value)) return { problem: { code: 'wrong-kind' } }
    if (value.length === 0) return undefined
    const { maxFiles } = { ...usual, ...question }
    if (!value.every(isSentFile) || new Set(value.map(({ id }) => id)).size < value.length)
      return { problem: { code: 'wrong-kind' } }
    if (value.length > maxFiles) return { problem: { code: 'too-many-files', limit: maxFiles } }
    const problem = value.map((each) => fileProblem(question, each)).find(Boolean)
    return problem ? { problem } : { answer: value.map(({ id, name, size }) => ({ id, name, size })) }
  },
  lines: (answer) => answer.map(({ name }) => name),
  // No name has a bar.
  cells: (answer) => [answer.map(({ name }) => name).join(' / ')],
  summarize: (given) => ({
    kind: 'files',
    files: given.flat().length,
    size: sum(given.flat().map(({ size }) => size)),
  }),
  scoring: { right: () => [], isByHand: () => true, share: () => 0 },
})

type FileQuestion = { kinds?: string[]; maxFiles?: number; maxSize?: number }

export const isFileId = (id: unknown): id is string =>
  typeof id === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)

const isSentFile = (value: unknown): value is SentFile => {
  const { id, name, size } = Object(value) as Record<string, unknown>
  return isFileId(id) && typeof name === 'string' && name !== '' && Number.isSafeInteger(size)
}

/** Without the dot. Nothing if its name has none. */
export const endingOf = (name: string): string | undefined => /\.([^.]+)$/.exec(name)?.[1]?.toLowerCase()

/** What it looks like, from its name. */
export const kindOfFile = (name: string): FileKind | undefined =>
  fileKinds.find((kind) => endings[kind].includes(endingOf(name) ?? ''))

/** The most that each file can have. The installation can have a lower limit than the question. */
export const largestFileOf = ({ maxSize = usual.maxSize }: FileQuestion, limit = largestSize) =>
  Math.min(maxSize, limit)
export const mostFilesOf = ({ maxFiles = usual.maxFiles }: FileQuestion) => maxFiles

/** The kinds that it takes, in their order. Nothing if it is any of them. */
export function kindsOf({ kinds = [] }: FileQuestion): FileKind[] | undefined {
  return kinds.length > 0 ? fileKinds.filter((kind) => kinds.includes(kind)) : undefined
}

/** For the window where files are chosen, such as `.pdf,.jpg`. */
export const acceptOf = (question: FileQuestion) =>
  kindsOf(question)
    ?.flatMap((kind) => endings[kind].map((ending) => `.${ending}`))
    .join()

/** Why a file is not accepted, before sending it. The browser and the server use this one. */
export function fileProblem(
  question: FileQuestion,
  { name, size }: Pick<SentFile, 'name' | 'size'>,
  limit?: number,
): Problem | undefined {
  const kind = kindOfFile(name)
  const kinds = kindsOf(question)
  if (programs.has(endingOf(name) ?? '')) return { code: 'program' }
  if (kinds && !(kind && kinds.includes(kind))) return { code: 'other-kind-of-file' }
  if (size === 0) return { code: 'empty-file' }
  const largest = largestFileOf(question, limit)
  return size > largest * 1_000_000 ? { code: 'too-heavy', limit: largest } : undefined
}
