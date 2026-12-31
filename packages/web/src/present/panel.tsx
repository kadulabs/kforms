import { type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'

const text = messages.present

interface Props {
  title: string
  isWide?: boolean
  /** Beside its title. */
  head?: ReactNode
  onClose: () => void
  children: ReactNode
}

/** What opens over what the room sees, and closes with Escape. */
export function Panel({ title, isWide = false, head, onClose, children }: Props) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const shown = dialog.current!
    shown.showModal()
    shown.querySelector<HTMLElement>('input[type=search], .icon-button')!.focus()
    return () => shown.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={isWide ? 'show__panel show__panel--wide' : 'show__panel'}
      aria-labelledby={id}
      onClose={() => !dialog.current?.open && onClose()}
    >
      <div className="show__panel-head">
        <h2 id={id}>{title}</h2>
        {head}
        <IconButton icon="close" label={text.close} onPress={onClose} />
      </div>
      {children}
    </dialog>
  )
}
