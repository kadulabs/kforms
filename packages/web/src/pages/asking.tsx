import { type FormEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './parts.tsx'

export interface AskingProps {
  title: string
  detail?: ReactNode
  /** What its button says, that does it. */
  action: string
  /** It cannot be undone. */
  isFinal?: boolean
  /** Neither can this, but it removes nothing. */
  startsAtCancel?: boolean
  /** It warns of nothing: something is written or chosen in it, and it starts there. */
  isForm?: boolean
  /** What has changed while it was being decided. */
  news?: string | undefined
  /** If it fails, it is said, and it can be tried again. */
  onConfirm: () => Promise<void>
  onClose: () => void
  /** What has to be written. */
  children?: ReactNode
}

interface Props extends AskingProps {
  /** To do nothing, and what is said if it fails. */
  text: { cancel: string; failed: string }
}

/** A question before what nobody wants to do by mistake. It is there while it is being asked. */
export function Asking({
  text,
  title,
  detail,
  action,
  isFinal = false,
  startsAtCancel = isFinal,
  isForm = false,
  news,
  onConfirm,
  onClose,
  children,
}: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<'doing' | 'failed'>()
  const isDoing = status === 'doing'
  // Before what is around goes, so that the focus goes back to where it was.
  useLayoutEffect(() => {
    const shown = dialog.current!
    shown.showModal()
    // What cannot be undone is not what Enter does.
    shown
      .querySelector<HTMLElement>(
        startsAtCancel || isForm ? 'input, select, textarea, .confirm__actions button' : '[type=submit]',
      )!
      .focus()
    return () => shown.close()
  }, [startsAtCancel, isForm])
  const confirm = async (event: FormEvent) => {
    event.preventDefault()
    if (isDoing) return
    setStatus('doing')
    try {
      await onConfirm()
      setStatus(undefined)
    } catch {
      setStatus('failed')
    }
  }
  return (
    <dialog
      ref={dialog}
      className="confirm"
      role={isForm ? undefined : 'alertdialog'}
      aria-labelledby={`${id}-title`}
      aria-describedby={detail ? `${id}-text` : undefined}
      // What is being done would go on.
      onCancel={(event) => isDoing && event.preventDefault()}
      // If it is open, it is what closed it before that arrives late.
      onClose={() => !dialog.current?.open && onClose()}
    >
      <form noValidate onSubmit={(event) => void confirm(event)}>
        <div className="confirm__body">
          <h2 className="confirm__title" id={`${id}-title`}>
            {title}
          </h2>
          <div role="alert">
            {status === 'failed' ? (
              <p className="notice notice--problem">{text.failed}</p>
            ) : (
              news && <p className="notice notice--changed">{news}</p>
            )}
          </div>
          {detail && (
            <p className="confirm__text" id={`${id}-text`}>
              {detail}
            </p>
          )}
          {children}
        </div>
        <div className="confirm__actions">
          <button
            type="button"
            className="button"
            aria-disabled={isDoing || undefined}
            onClick={() => !isDoing && onClose()}
          >
            {text.cancel}
          </button>
          <button
            type="submit"
            className={`button ${isFinal ? 'button--danger' : 'button--primary'}`}
            aria-disabled={isDoing || undefined}
          >
            {isFinal && <Icon name="remove" />}
            {action}
          </button>
        </div>
      </form>
    </dialog>
  )
}
