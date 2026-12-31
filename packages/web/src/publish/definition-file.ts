import { type Form, type ImageContents, imagesOf, mistakeText, readFormFile, writeForm } from '@kforms/core'
import { getImage, sendImage } from '../api.ts'
import { messages } from '../messages.ts'

const text = messages.newForm.file

/** The browser asks where to keep it, or leaves it with the other downloads. It has its images inside: it is worth anywhere. */
export async function saveFile(slug: string, form: Form): Promise<void> {
  const needed = new Set(imagesOf(form).map(({ image }) => image.sha256))
  const images: ImageContents = {}
  for (const sha256 of needed) images[sha256] = await asData(await getImage(sha256))
  const address = URL.createObjectURL(new Blob([writeForm(form, images)], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: address, download: `${slug}.json` })
  link.click()
  URL.revokeObjectURL(address)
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
export async function sendImages(images: ImageContents): Promise<string | undefined> {
  for (const [sha256, address] of Object.entries(images)) {
    const content = bytesOf(address)
    const kept =
      content &&
      (await sendImage(new Blob([content]), {
        onProgress: () => undefined,
        signal: new AbortController().signal,
      }))
    if (!kept || ('status' in kept && [413, 422].includes(kept.status))) return text.image
    if ('status' in kept) throw new Error('It could not be sent.')
    if (kept.sha256 !== sha256) return text.image
  }
  return undefined
}

function bytesOf(address: string): Uint8Array<ArrayBuffer> | undefined {
  try {
    return Uint8Array.from(atob(address.slice(address.indexOf(',') + 1)), (letter) => letter.charCodeAt(0))
  } catch {
    return undefined
  }
}
