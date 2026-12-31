import { questionsIn, type Understood } from './guess.ts'
import type { Piece } from './line.ts'

/** In megabytes, of a million each. */
export const largestDocument = 10
/** With fewer letters in each page, what there is are photos. */
const fewLetters = 15
/** What is written inside a document of Word: with more, the browser would stop for too long. */
const largestText = 40_000_000

export type DocumentProblem =
  | 'too-heavy'
  /** Neither of Word nor a PDF. */
  | 'other-kind'
  /** Of Word before 2007. */
  | 'old-word'
  | 'password'
  /** Photos of pages, without letters. */
  | 'scanned'
  | 'no-questions'
  | 'broken'

export interface Progress {
  page: number
  pages: number
}

export type Reading =
  | { understood: Understood }
  | { problem: DocumentProblem }
  /** It was the definition of a form. */
  | { definition: string }

type Options = { signal: AbortSignal; onProgress: (progress: Progress) => void }

/** What a document asks. It is read here: it is not sent anywhere. */
export async function readDocument(file: File, options: Options): Promise<Reading> {
  if (file.size > largestDocument * 1_000_000) return { problem: 'too-heavy' }
  const content = new Uint8Array(await file.arrayBuffer())
  const kind = kindOf(content)
  if (kind === 'definition') return { definition: new TextDecoder().decode(content) }
  if (kind !== 'word' && kind !== 'pdf') return { problem: kind }
  try {
    const read = await (kind === 'word' ? readWordFile(content) : readPdfFile(content, options))
    options.signal.throwIfAborted()
    if ('problem' in read) return read
    const { understand } = await import('./understand.ts')
    const understood = understand(read.pieces, file.name)
    return questionsIn(understood.parts).length > 0 ? { understood } : { problem: 'no-questions' }
  } catch (error) {
    options.signal.throwIfAborted()
    const isLocked = error instanceof Error && error.name === 'PasswordException'
    return { problem: isLocked ? 'password' : 'broken' }
  }
}

/** By how it begins: its name can say another thing. */
export function kindOf(
  content: Uint8Array,
): 'word' | 'pdf' | 'definition' | 'old-word' | 'password' | 'other-kind' {
  const startsWith = (...bytes: number[]) => bytes.every((byte, at) => content[at] === byte)
  if (startsWith(0x50, 0x4b, 0x03, 0x04)) return 'word'
  if (latin(content.subarray(0, 1024)).includes('%PDF-')) return 'pdf'
  // The files of Office before 2007, and also the new ones when they have a password.
  if (startsWith(0xd0, 0xcf, 0x11, 0xe0))
    return includesWide(content, 'EncryptedPackage') ? 'password' : 'old-word'
  return /^\uFEFF?\s*\{/.test(new TextDecoder().decode(content.subarray(0, 64))) ? 'definition' : 'other-kind'
}

const latin = (content: Uint8Array) => String.fromCodePoint(...content)

/** With two bytes for each letter. */
function includesWide(content: Uint8Array, text: string): boolean {
  const wanted = [...text].flatMap((letter) => [letter.codePointAt(0)!, 0])
  return content.some((_, at) => wanted.every((byte, index) => content[at + index] === byte))
}

type Pieces = { pieces: Piece[] } | { problem: DocumentProblem }

async function readWordFile(content: Uint8Array): Promise<Pieces> {
  const [{ unzipSync }, { mainPartOf, readWord }] = await Promise.all([import('fflate'), import('./word.ts')])
  let total = 0
  const files = unzipSync(content, {
    filter({ name, originalSize }) {
      const isWanted = /\.(?:xml|rels)$/.test(name)
      if (isWanted) total += originalSize
      return isWanted && total <= largestText
    },
  })
  if (total > largestText) return { problem: 'too-heavy' }
  const main = mainPartOf(files)
  // Also the spreadsheets, and the documents of LibreOffice, are several files together.
  if (!main || !/<w:document\b/.test(latin(files[main]!.subarray(0, 4000)))) return { problem: 'other-kind' }
  return { pieces: readWord(files, main) }
}

async function readPdfFile(content: Uint8Array, { signal, onProgress }: Options): Promise<Pieces> {
  const [{ readPdf }, { readLayout }, { pdfWorker }] = await Promise.all([
    import('./pdf.ts'),
    import('./layout.ts'),
    import('./pdf-worker.ts'),
  ])
  const pages = await readPdf(content, {
    worker: pdfWorker,
    signal,
    onPage: (page, all) => onProgress({ page, pages: all }),
  })
  const letters = pages.reduce(
    (total, { texts }) => total + texts.reduce((sum, { text }) => sum + text.trim().length, 0),
    0,
  )
  return letters < fewLetters * pages.length ? { problem: 'scanned' } : { pieces: readLayout(pages) }
}
