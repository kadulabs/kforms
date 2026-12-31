import { messages } from '../messages.ts'

const { pick } = messages.collections

interface Props {
  total: number
  isAll: boolean
  /** All of them, or none if they already are. */
  onAll: () => void
  onCancel: () => void
  onPut: () => void
  /** Nothing if no collection is open. */
  onTakeOut: (() => void) | undefined
}

/** What can be done with the ones that are chosen. It is always seen, under the list. */
export function Picked({ total, isAll, onAll, onCancel, onPut, onTakeOut }: Props) {
  const isNone = total === 0
  return (
    <div className="picked" role="group" aria-label={pick.with}>
      <p role="status">
        <strong>{pick.total(total)}</strong>
      </p>
      <button type="button" className="link-button" onClick={onAll}>
        {isAll ? pick.none : pick.all}
      </button>
      <button type="button" className="link-button" onClick={onCancel}>
        {messages.confirm.cancel}
      </button>
      <div className="picked__do">
        {onTakeOut && (
          <button type="button" className="button" disabled={isNone} onClick={onTakeOut}>
            {pick.takeOut}
          </button>
        )}
        <button
          type="button"
          className="button button--primary"
          aria-haspopup="dialog"
          disabled={isNone}
          onClick={onPut}
        >
          {onTakeOut ? pick.putInOther : pick.put}
        </button>
      </div>
    </div>
  )
}
