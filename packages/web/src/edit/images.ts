import { useRef, useState } from 'react'
import type { KeptImage } from '@kaduforms/api'
import { type Refusal, sendImage } from '../api.ts'
import { messages } from '../messages.ts'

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

const problemOf = ({ status }: Refusal): string =>
  status === 413 ? text.problems.heavy : status === 429 ? text.problems.tooMany : text.problems.failed

interface Sending {
  name: string
  /** How much has already gone, from 0 to 1. */
  part: number
}

/** To send an image that somebody chooses. `onArrive` receives it some time later, when the form can already be another one. */
export function useSendImage(longest: number, onArrive: (image: KeptImage) => void) {
  const [sending, setSending] = useState<Sending>()
  const [problem, setProblem] = useState<string>()
  const running = useRef<AbortController>(undefined)

  const send = async (file: File) => {
    if (!accepted.includes(file.type)) return setProblem(text.problems.other)
    const controller = new AbortController()
    running.current?.abort()
    running.current = controller
    setProblem(undefined)
    setSending({ name: file.name, part: 0 })
    const finish = (what?: string) => {
      // It has been cancelled, or there is another one.
      if (running.current !== controller || controller.signal.aborted) return
      setSending(undefined)
      setProblem(what)
    }
    let prepared: Blob
    try {
      prepared = await prepare(file, longest)
    } catch {
      return finish(text.problems.broken)
    }
    try {
      const result = await sendImage(prepared, {
        signal: controller.signal,
        onProgress: (part) => {
          if (running.current === controller) setSending({ name: file.name, part })
        },
      })
      if ('status' in result) return finish(problemOf(result))
      if (!controller.signal.aborted) onArrive(result)
      return finish()
    } catch {
      return finish(text.problems.failed)
    }
  }
  const cancel = () => {
    running.current?.abort()
    setSending(undefined)
  }
  return { sending, problem, send: (file: File) => void send(file), cancel }
}
