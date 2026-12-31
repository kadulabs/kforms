import type { Progress } from '@kaduforms/core'
import { messages } from '../messages.ts'

const text = messages.edit.languages

/** What there is in a language and still says the same as the original. */
export function Done({ progress: { total, missing, old } }: { progress: Progress }) {
  const done = total - missing - old
  return (
    <div className="done">
      <progress className="done__bar" value={done} max={Math.max(total, 1)} aria-hidden="true" />
      <span>{text.progress(done, total)}</span>
    </div>
  )
}
