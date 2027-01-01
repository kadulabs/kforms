import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { messages } from '../messages.ts'

type Say = (notice: Notice | undefined) => void

/** What has just happened, and how to undo it. */
export interface Notice {
  text: ReactNode
  /** It can have something else to say then. */
  undo?: (say: Say) => Promise<void>
  link?: { to: string; text: string }
  isProblem?: boolean
}

let toSay: Notice | undefined

/** What has happened in a page that is being left. The one that is opened says it. */
export const sayNext = (notice: Notice) => void (toSay = notice)

/** What a page has to say, that can be something from the one before. */
export function useNotice() {
  const [notice, setNotice] = useState(toSay)
  // Only once.
  useEffect(() => void (toSay = undefined), [])
  return [notice, setNotice] as const
}

/** It takes the focus, because what was pressed may no longer be there. */
export function NoticeLine({ notice, say = () => undefined }: { notice: Notice | undefined; say?: Say }) {
  const line = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (notice) line.current?.focus()
  }, [notice])
  if (!notice) return null
  return (
    <div
      className={`notice ${notice.isProblem ? 'notice--problem' : ''}`}
      role="group"
      aria-labelledby="notice-text"
      tabIndex={-1}
      ref={line}
    >
      <p id="notice-text">{notice.text}</p>
      {notice.undo && (
        <button type="button" className="link-button" onClick={() => void notice.undo!(say)}>
          {messages.members.undo}
        </button>
      )}
      {notice.link && (
        <Link className="link-button" to={notice.link.to}>
          {notice.link.text}
        </Link>
      )}
    </div>
  )
}

/** What has been done in the page before this one. */
export function JustDone() {
  const [notice] = useNotice()
  return <NoticeLine notice={notice} />
}
