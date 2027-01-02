import { useState } from 'react'
import { signInAddress } from '../api.ts'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'

export type SendProblem =
  | 'failed'
  | 'too-many'
  | 'closed'
  | 'suspended'
  | 'not-changed'
  | 'refused'
  | 'signed-out'
  | 'not-allowed'
  | 'already-answered'
  | 'conditions-changed'
  | 'now-timed'
  | 'files-gone'
  | 'full'
  | 'nothing-changed'

export interface Sending {
  isSending: boolean
  problem?: SendProblem | undefined
  /** How many files have not arrived yet. */
  waitsFor?: number
}

/** What has gone wrong, before the button: it is read there, and what is written is still in its place. */
export function SendProblemText({ problem }: Sending) {
  const { send: text } = useWords()
  return (
    <div role="alert">
      {problem && (
        <div className="error-summary error-summary--send">
          <h3>
            <Icon name="alert" />
            {text.problems[problem].title}
          </h3>
          <p>{text.problems[problem].detail}</p>
          {problem === 'signed-out' && (
            <a className="button" href={signInAddress(location.href)}>
              {text.signIn}
            </a>
          )}
          {(problem === 'conditions-changed' || problem === 'now-timed') && (
            <button type="button" className="button" onClick={() => location.reload()}>
              {text.reload}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Why it cannot be sent yet, that is only a matter of time. */
export function Waiting({ waitsFor = 0 }: Sending) {
  const { send: text, fill } = useWords()
  const [hasWaited, setHasWaited] = useState(false)
  if (waitsFor > 0 && !hasWaited) setHasWaited(true)
  return (
    <div role="status">
      {waitsFor > 0 ? (
        <p className="wait">
          <progress className="file__bar" aria-label={fill.files.waiting} />
          {text.waitsFor(waitsFor)}
        </p>
      ) : (
        hasWaited && <p className="visually-hidden">{text.canSend}</p>
      )}
    </div>
  )
}

/** It is never `disabled`: the focus would be lost. */
export function SendButton({ isSending, waitsFor = 0 }: Sending) {
  const { send: text } = useWords()
  return (
    <button
      className="button button--primary"
      type="submit"
      aria-disabled={isSending || waitsFor > 0 || undefined}
    >
      {isSending ? text.sending : text.send}
    </button>
  )
}
