import type { Mark, MarkChange } from '@kaduforms/api'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRevalidator } from 'react-router'

/** After the last letter, before what is written is kept. */
const pause = 1000
/** Of all of it together, and not of one of its answers. No question has an identifier without letters. */
export const ofAll = ''

export type MarkingStatus = 'saving' | 'saved' | 'failed'

export interface Marking {
  /** By the answer of which they are. */
  marks: Readonly<Record<string, Mark>>
  comment: string
  /** Nothing until something changes. */
  status: MarkingStatus | undefined
  /** With `null`, the ones that it has by itself. What is written with the keyboard can wait for the next letter. */
  give: (answer: string, points: number | null, isWritten?: boolean) => void
  /** Without an answer, of all of it. */
  say: (answer: string | undefined, comment: string) => void
  /** What was waiting is kept now, and also what could not be kept before. */
  keep: () => void
}

interface Marked {
  /** What was already said, when the page was opened. */
  marks: Record<string, Mark>
  comment?: string | undefined
  /** To keep it. It has to be always the same one. */
  send: (answer: string, change: MarkChange) => Promise<unknown>
}

/** What somebody says of several answers: the ones of a person, or the ones to a question. It is seen at once, and it is kept by itself. */
export function useMarking({ marks: before, comment: said = '', send }: Marked): Marking {
  const { revalidate } = useRevalidator()
  const [marks, setMarks] = useState(before)
  const [comment, setComment] = useState(said)
  const [status, setStatus] = useState<MarkingStatus>()
  const queue = useRef(new Map<string, MarkChange>())
  const timer = useRef<number>(undefined)
  const isSending = useRef(false)
  const isHere = useRef(true)

  const keep = useCallback(async () => {
    clearTimeout(timer.current)
    if (isSending.current || queue.current.size === 0) return
    isSending.current = true
    const isKept = await sendAll(queue.current, send)
    isSending.current = false
    setStatus(isKept ? 'saved' : 'failed')
    // Who has already gone to another page can have read it before it was kept.
    if (!isHere.current) void revalidate()
  }, [revalidate, send])

  useEffect(() => {
    isHere.current = true
    return () => {
      isHere.current = false
      void keep()
    }
  }, [keep])

  const change = (answer: string, next: MarkChange, isWritten: boolean) => {
    queue.current.set(answer, { ...queue.current.get(answer), ...next })
    setStatus('saving')
    clearTimeout(timer.current)
    if (isWritten) timer.current = window.setTimeout(() => void keep(), pause)
    else void keep()
  }

  return {
    marks,
    comment,
    status,
    give: (answer, points, isWritten = false) => {
      setMarks((all) => ({ ...all, [answer]: withPoints(all[answer], points) }))
      change(answer, { points }, isWritten)
    },
    say: (answer, words) => {
      if (answer === undefined) setComment(words)
      else setMarks((all) => ({ ...all, [answer]: { ...all[answer], comment: words } }))
      change(answer ?? ofAll, { comment: words }, true)
    },
    keep: () => void keep(),
  }
}

function withPoints({ comment }: Mark = {}, points: number | null): Mark {
  const said = comment !== undefined && { comment }
  return points === null ? { ...said } : { ...said, points, givenBy: { name: '', isYou: true } }
}

/** One after another. What fails stays in the queue, with what has been changed in the meantime. */
async function sendAll(queue: Map<string, MarkChange>, send: Marked['send']): Promise<boolean> {
  const [first] = queue
  if (!first) return true
  const [answer, change] = first
  queue.delete(answer)
  try {
    await send(answer, change)
  } catch {
    queue.set(answer, { ...change, ...queue.get(answer) })
    return false
  }
  return sendAll(queue, send)
}
