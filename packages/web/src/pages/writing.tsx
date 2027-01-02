import { type FormEvent, type ReactNode, useState } from 'react'
import { Icon } from './parts.tsx'

/** What has been begun and not sent, by where: it is there when somebody comes back to it. */
const begun = new Map<string, string>()

/** What is being written in a place. Nothing if nothing is. */
export function useWriting(place: string) {
  const [written, setWritten] = useState(() => begun.get(place))
  const write = (next: string | undefined) => {
    setWritten(next)
    if (next) begun.set(place, next)
    else begun.delete(place)
  }
  return [written, write] as const
}

interface Props {
  id: string
  text: Record<'label' | 'help' | 'add' | 'blank' | 'cancel' | 'failed', string>
  longest: number
  rows?: number
  /** What helps to write it. */
  more?: ReactNode
  written: string
  onWrite: (next: string) => void
  /** It says what is wrong, if it has not been kept although the server has answered. */
  onAdd: (written: string) => Promise<string | undefined>
  /** After it is kept, or if it is not going to be. */
  onClose: () => void
}

/** Where something is written to be kept as it is: a note, or a message. */
export function Writing({ id, text, longest, rows = 2, more, written, onWrite, onAdd, onClose }: Props) {
  const [problem, setProblem] = useState<string>()
  const [isAdding, setIsAdding] = useState(false)
  const isBlank = problem === text.blank
  const add = async (event: FormEvent) => {
    event.preventDefault()
    if (isAdding) return
    if (!written.trim()) {
      setProblem(text.blank)
      document.getElementById(id)?.focus()
      return
    }
    setIsAdding(true)
    const wrong = await onAdd(written).catch(() => text.failed)
    setIsAdding(false)
    setProblem(wrong)
    if (wrong === undefined) onClose()
  }
  return (
    <form className="notes__new" noValidate onSubmit={(event) => void add(event)}>
      <label className="visually-hidden" htmlFor={id}>
        {text.label}
      </label>
      <textarea
        id={id}
        className="input"
        rows={rows}
        maxLength={longest}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- The button that was pressed is no longer there, and this is in its place.
        autoFocus={written === ''}
        aria-invalid={isBlank || undefined}
        aria-describedby={problem ? `${id}-problem ${id}-help` : `${id}-help`}
        value={written}
        onChange={({ target }) => {
          setProblem(undefined)
          onWrite(target.value)
        }}
      />
      {problem && (
        <p className="question__error" id={`${id}-problem`} role="alert">
          <Icon name="alert" />
          <span>{problem}</span>
        </p>
      )}
      {more}
      <div className="notes__do">
        <p id={`${id}-help`}>{text.help}</p>
        <button type="button" className="button" onClick={onClose}>
          {text.cancel}
        </button>
        <button type="submit" className="button button--primary" aria-disabled={isAdding || undefined}>
          {text.add}
        </button>
      </div>
    </form>
  )
}
