import { signInAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { atTime } from '../when.ts'
import type { SaveStatus } from './saver.ts'

const text = messages.edit

interface Props {
  status: SaveStatus
  onRetry: () => void
}

/** In the bar: whether it is saved. Only the problems are said to who does not see it: the rest changes all the time. */
export function SaveState({ status: { kind }, onRetry }: Props) {
  if (kind === 'saved' || kind === 'saving')
    return (
      <p className={`save-state save-state--${kind}`}>
        <Icon name="saved" />
        {text[kind]}
      </p>
    )
  return (
    <>
      <p className="save-state save-state--failed" role="alert">
        <Icon name="alert" />
        {text.failed}
      </p>
      {kind === 'failed' && (
        <button type="button" className="link-button" onClick={onRetry}>
          {text.retry}
        </button>
      )}
    </>
  )
}

interface ProblemProps extends Props {
  onTakeTheirs: () => void
  onKeepMine: () => void
}

/** Under the bar: what somebody has to decide before anything else is saved. */
export function SaveProblem({ status, onRetry, onTakeTheirs, onKeepMine }: ProblemProps) {
  if (status.kind === 'signed-out')
    return (
      <div className="conflict" role="alert">
        <p>
          <strong>{text.signedOut.title}</strong> {text.signedOut.detail}
        </p>
        <div className="conflict__actions">
          <a className="button" href={signInAddress('/manage')} target="_blank" rel="noreferrer">
            {text.signedOut.signIn}
          </a>
          <button type="button" className="button" onClick={onRetry}>
            {text.retry}
          </button>
        </div>
      </div>
    )
  if (status.kind !== 'conflict') return null
  return (
    <div className="conflict" role="alert">
      <p>
        <strong>{text.conflict.title(atTime(new Date(status.last.savedAt)))}</strong> {text.conflict.detail}
      </p>
      <div className="conflict__actions">
        <button type="button" className="button" onClick={onTakeTheirs}>
          {text.conflict.takeTheirs}
        </button>
        <button type="button" className="button" onClick={onKeepMine}>
          {text.conflict.keepMine}
        </button>
      </div>
    </div>
  )
}
