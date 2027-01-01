import type { KeptImage } from '@kaduforms/api'
import { type Refusal, sendImage } from '../api.ts'
import { messages } from '../messages.ts'
import { useSending } from './use-sending.ts'

const text = messages.edit.properties.image

/** What the window to choose one offers. */
export const accepted = ['image/jpeg', 'image/png', 'image/webp']
/** In pixels, on its longest side. What is bigger is not seen, and it takes longer to arrive. */
export const longestSide = { ofQuestion: 2000, ofOption: 800 }
/** In bytes, like the server. */
const largest = 5_000_000

/** The size that it will have, with the same shape. */
export function fit(width: number, height: number, longest: number): [width: number, height: number] {
  const scale = Math.min(1, longest / Math.max(width, height))
  return [width, height].map((side) => Math.max(1, Math.round(side * scale))) as [number, number]
}

/**
 * An image as it is sent: not bigger than what is seen. A photo is always written again, and then it does not say any more where
 * it was taken, or with what.
 */
async function prepare(file: Blob, longest: number): Promise<Blob> {
  const drawing = await createImageBitmap(file)
  try {
    const [width, height] = fit(drawing.width, drawing.height, longest)
    if (file.type === 'image/png' && width === drawing.width && file.size <= largest) return file
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext('2d')!
    context.imageSmoothingQuality = 'high'
    context.drawImage(drawing, 0, 0, width, height)
    const written = await canvas.convertToBlob({ type: file.type, quality: 0.85 })
    if (written.size <= largest) return written
    // It is a photo in a format for drawings. In this one it can have no transparency: behind it there is white.
    context.globalCompositeOperation = 'destination-over'
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    return await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
  } finally {
    drawing.close()
  }
}

const whyNot = ({ status }: Refusal): string =>
  status === 413 ? text.problems.heavy : status === 429 ? text.problems.tooMany : text.problems.failed

/** To send an image that somebody chooses. */
export const useSendImage = (longest: number, onArrive: (image: KeptImage) => void) =>
  useSending<KeptImage>(
    {
      review: ({ type }) => (accepted.includes(type) ? undefined : text.problems.other),
      prepare: (file) => prepare(file, longest),
      send: (content, _name, options) => sendImage(content, options),
      whyNot,
      broken: text.problems.broken,
      failed: text.problems.failed,
    },
    onArrive,
  )
