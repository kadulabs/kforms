import { useEffect, useRef } from 'react'
import { messages } from '../messages.ts'

/** What has just happened, and how to undo it. */
export interface Notice {
  text: string
  undo?: () => Promise<void>
  isProblem?: boolean
}

/** It takes the focus, because what was pressed may no longer be there. */
export function NoticeLine({ notice }: { notice: Notice | undefined }) {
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
        <button type="button" className="link-button" onClick={() => void notice.undo!()}>
          {messages.members.undo}
        </button>
      )}
    </div>
  )
}
