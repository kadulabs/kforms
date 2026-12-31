import { signInAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

export type SendProblem =
  | 'failed'
  | 'too-many'
  | 'closed'
  | 'not-changed'
  | 'refused'
  | 'signed-out'
  | 'not-allowed'
  | 'already-answered'
  | 'conditions-changed'
  | 'now-timed'

export interface Sending {
  isSending: boolean
  problem?: SendProblem | undefined
}

const text = messages.send

/** What has gone wrong, before the button: it is read there, and what is written is still in its place. */
export function SendProblemText({ problem }: Sending) {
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

/** It is never `disabled`: the focus would be lost. */
export function SendButton({ isSending }: Sending) {
  return (
    <button className="button button--primary" type="submit" aria-disabled={isSending || undefined}>
      {isSending ? text.sending : text.send}
    </button>
  )
}
