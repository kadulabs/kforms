import { useRef, useState } from 'react'
import type { Refusal, SendOptions } from '../api.ts'

interface Sending {
  name: string
  /** How much has already gone, from 0 to 1. */
  part: number
}

interface Way<Kept> {
  /** What is wrong with a file, before anything of it is sent. */
  review: (file: File) => string | undefined
  /** What is sent. If it fails, `broken` is said. */
  prepare?: (file: File) => Promise<Blob>
  send: (content: Blob, name: string, options: SendOptions) => Promise<Kept | Refusal>
  whyNot: (refusal: Refusal) => string
  broken?: string
  failed: string
}

/** To send a file that somebody chooses. `onArrive` receives it some time later, when the form can already be another one. */
export function useSending<Kept extends object>(way: Way<Kept>, onArrive: (kept: Kept) => void) {
  const [sending, setSending] = useState<Sending>()
  const [problem, setProblem] = useState<string>()
  const running = useRef<AbortController>(undefined)

  const send = async (file: File) => {
    const wrong = way.review(file)
    if (wrong) return setProblem(wrong)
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
    let content: Blob
    try {
      content = way.prepare ? await way.prepare(file) : file
    } catch {
      return finish(way.broken)
    }
    try {
      const result = await way.send(content, file.name, {
        signal: controller.signal,
        onProgress: (part) => {
          if (running.current === controller) setSending({ name: file.name, part })
        },
      })
      if ('status' in result) return finish(way.whyNot(result as Refusal))
      if (!controller.signal.aborted) onArrive(result as Kept)
      return finish()
    } catch {
      return finish(way.failed)
    }
  }
  const cancel = () => {
    running.current?.abort()
    setSending(undefined)
  }
  return { sending, problem, send: (file: File) => void send(file), cancel }
}

/** Without what each one sends. */
export type Sender = ReturnType<typeof useSending>
