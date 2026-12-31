import type { ManagedSubmission, Mark, MarkChange } from '@kforms/api'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useRevalidator } from 'react-router'
import { commentSubmission, markAnswer } from '../api.ts'
import { useManagedForm } from './form-layout.tsx'

/** After the last letter, before what is written is kept. */
const pause = 1000
/** Of all of it together, and not of a question. No question has an identifier without letters. */
const ofAll = ''

export type MarkingStatus = 'saving' | 'saved' | 'failed'

export interface Marking {
  marks: Readonly<Record<string, Mark>>
  comment: string
  /** Nothing until something changes. */
  status: MarkingStatus | undefined
  /** With `null`, the ones that it has by itself. What is written with the keyboard can wait for the next letter. */
  give: (question: string, points: number | null, isWritten?: boolean) => void
  /** Without a question, of all of it. */
  say: (question: string | undefined, comment: string) => void
  /** What was waiting is kept now, and also what could not be kept before. */
  keep: () => void
}

/** What somebody says of a submission. It is seen at once, and it is kept by itself. */
export function useMarking({ number, marks: before = {}, comment: said = '' }: ManagedSubmission): Marking {
  const { slug } = useManagedForm()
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
    const isKept = await sendAll(queue.current, (question, change) =>
      question === ofAll
        ? commentSubmission(slug, number, change.comment!)
        : markAnswer(slug, number, question, change),
    )
    isSending.current = false
    setStatus(isKept ? 'saved' : 'failed')
    // Who has already gone to another page can have read it before it was kept.
    if (!isHere.current) void revalidate()
  }, [number, revalidate, slug])

  useEffect(() => {
    isHere.current = true
    return () => {
      isHere.current = false
      void keep()
    }
  }, [keep])

  const change = (question: string, next: MarkChange, isWritten: boolean) => {
    queue.current.set(question, { ...queue.current.get(question), ...next })
    setStatus('saving')
    clearTimeout(timer.current)
    if (isWritten) timer.current = window.setTimeout(() => void keep(), pause)
    else void keep()
  }

  return {
    marks,
    comment,
    status,
    give: (question, points, isWritten = false) => {
      setMarks((all) => ({ ...all, [question]: withPoints(all[question], points) }))
      change(question, { points }, isWritten)
    },
    say: (question, words) => {
      if (question === undefined) setComment(words)
      else setMarks((all) => ({ ...all, [question]: { ...all[question], comment: words } }))
      change(question ?? ofAll, { comment: words }, true)
    },
    keep: () => void keep(),
  }
}

function withPoints({ comment }: Mark = {}, points: number | null): Mark {
  const said = comment !== undefined && { comment }
  return points === null ? { ...said } : { ...said, points, givenBy: { name: '', isYou: true } }
}

/** One after another. What fails stays in the queue, with what has been changed in the meantime. */
async function sendAll(
  queue: Map<string, MarkChange>,
  send: (question: string, change: MarkChange) => Promise<unknown>,
): Promise<boolean> {
  const [first] = queue
  if (!first) return true
  const [question, change] = first
  queue.delete(question)
  try {
    await send(question, change)
  } catch {
    queue.set(question, { ...change, ...queue.get(question) })
    return false
  }
  return sendAll(queue, send)
}
