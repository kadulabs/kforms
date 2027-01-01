import {
  type DocumentContents,
  documentsOf,
  type Form,
  type ImageContents,
  imagesOf,
  mistakeText,
  readFormFile,
  writeForm,
} from '@kaduforms/core'
import { getContent, type Refusal, sendDocument, sendImage, type SendOptions } from '../api.ts'
import { documentAddress } from '../fill/handouts.tsx'
import { imageAddress } from '../fill/picture.tsx'
import { messages } from '../messages.ts'
import { saveAs } from '../save-as.ts'

const text = messages.newForm.file

/** It has its images and its documents inside: it is worth anywhere. */
export async function saveFile(slug: string, form: Form): Promise<void> {
  const images = await contentsOf(
    imagesOf(form).map(({ image }) => ({ sha256: image.sha256, address: imageAddress(image) })),
  )
  const documents = await contentsOf(
    documentsOf(form).map(({ document }) => ({
      sha256: document.sha256,
      address: documentAddress(document),
    })),
  )
  saveAs(new Blob([writeForm(form, images, documents)], { type: 'application/json' }), `${slug}.json`)
}

/** One that is in several places is only asked for once. */
async function contentsOf(needed: { sha256: string; address: string }[]): Promise<Record<string, string>> {
  const contents: Record<string, string> = {}
  for (const { sha256, address } of needed) contents[sha256] ??= await asData(await getContent(address))
  return contents
}

const asData = (content: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => resolve(reader.result as string))
    reader.addEventListener('error', () => reject(reader.error!))
    reader.readAsDataURL(content)
  })

const mostMistakes = 3

export interface FormFile {
  form: Form
  images: ImageContents
  documents: DocumentContents
}

/** The form that a file has, or what is wrong with it. */
export function readFile(content: string): FormFile | { problem: string } {
  let value: unknown
  try {
    value = JSON.parse(content)
  } catch {
    return { problem: text.notJson }
  }
  if (typeof value !== 'object' || value === null || !('schemaVersion' in value))
    return { problem: text.other }
  const result = readFormFile(value)
  if ('form' in result) return result
  const { mistakes } = result
  if (mistakes[0]!.code === 'newer-version') return { problem: mistakeText(mistakes[0]!) }
  const more = mistakes.length - mostMistakes
  const written = mistakes.slice(0, mostMistakes).map(mistakeText)
  return { problem: [text.wrong, ...written, ...(more > 0 ? [text.more(more)] : [])].join(' ') }
}

/** Before the form, that needs them. It returns what is wrong, if one of them could not be. */
export async function sendContents({ form, images, documents }: FormFile): Promise<string | undefined> {
  const names = new Map(documentsOf(form).map(({ document }) => [document.sha256, document.name]))
  const isEveryImageHere = await sendAll(images, (_sha256, content) => sendImage(content, aside()))
  if (!isEveryImageHere) return text.image
  const isEveryDocumentHere = await sendAll(documents, (sha256, content) =>
    sendDocument(content, names.get(sha256) ?? sha256, aside()),
  )
  return isEveryDocumentHere ? undefined : text.document
}

/** Nobody sees how it goes. */
const aside = (): SendOptions => ({ onProgress: () => undefined, signal: new AbortController().signal })

async function sendAll(
  contents: Record<string, string>,
  sendOne: (sha256: string, content: Blob) => Promise<{ sha256: string } | Refusal>,
): Promise<boolean> {
  for (const [sha256, address] of Object.entries(contents)) {
    const content = bytesOf(address)
    const kept = content && (await sendOne(sha256, new Blob([content])))
    if (!kept || ('status' in kept && [409, 413, 422].includes(kept.status))) return false
    if ('status' in kept) throw new Error('It could not be sent.')
    if (kept.sha256 !== sha256) return false
  }
  return true
}

function bytesOf(address: string): Uint8Array<ArrayBuffer> | undefined {
  try {
    return Uint8Array.from(atob(address.slice(address.indexOf(',') + 1)), (letter) => letter.charCodeAt(0))
  } catch {
    return undefined
  }
}
