import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import type { SaveStatus } from './saver.ts'

const text = messages.edit

interface Props {
  status: SaveStatus
  /** How many texts have to be decided. */
  undecided: number
  onRetry: () => void
  /** To go to one of those texts. */
  onDecide: () => void
}

/** In the bar: whether it is saved. Only what is wrong is said to who does not see it: the rest changes all the time. */
export function SaveState({ status: { kind }, undecided, onRetry, onDecide }: Props) {
  if (kind === 'offline')
    return (
      <p className="save-state save-state--offline">
        <Icon name="offline" />
        {text.offline.short}
      </p>
    )
  if (undecided > 0 && (kind === 'saved' || kind === 'saving'))
    return (
      <p className="save-state save-state--clash" id="undecided" role="status">
        <Icon name="clash" />
        <button type="button" className="link-button" onClick={onDecide}>
          {text.together.undecided(undecided)}
        </button>
      </p>
    )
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
