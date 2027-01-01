import type { ManagedSubmission, Note } from '@kaduforms/api'
import { type FormEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRevalidator } from 'react-router'
import { addNote, removeNote, statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { longDate } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { longest } from './giving.tsx'

const text = messages.notes

/** What has been begun and not kept, by submission: it is there when somebody comes back to it. */
const begun = new Map<string, string>()

/** What who sees the submissions writes down of one of them. Who has sent it never reads it. */
export function Notes({ number, notes }: Pick<ManagedSubmission, 'number' | 'notes'>) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const place = `${slug}/${number}`
  /** Nothing if none is being written. */
  const [written, setWritten] = useState(() => begun.get(place))
  const [problem, setProblem] = useState<'blank' | 'failed'>()
  const [isAdding, setIsAdding] = useState(false)
  const [removing, setRemoving] = useState<Note>()
  const start = useRef<HTMLButtonElement>(null)

  const write = (next: string | undefined) => {
    setWritten(next)
    setProblem(undefined)
    if (next) begun.set(place, next)
    else begun.delete(place)
  }
  const close = () => {
    flushSync(() => write(undefined))
    start.current?.focus()
  }
  const add = async (event: FormEvent) => {
    event.preventDefault()
    if (isAdding || written === undefined) return
    if (!written.trim()) {
      setProblem('blank')
      document.getElementById('note')?.focus()
      return
    }
    setIsAdding(true)
    try {
      await addNote(slug, number, written)
      await revalidate()
      close()
    } catch {
      setProblem('failed')
    } finally {
      setIsAdding(false)
    }
  }
  const remove = async ({ id }: Note) => {
    try {
      await removeNote(slug, number, id)
    } catch (error) {
      // It was no longer there.
      if (statusOf(error) !== 404) throw error
    }
    await revalidate()
    flushSync(() => setRemoving(undefined))
    start.current?.focus()
  }
  return (
    <section className="block notes" aria-labelledby="notes">
      <div className="block__bar">
        <h3 className="block__title" id="notes">
          {text.title}
        </h3>
        {written === undefined && (
          <button type="button" className="link-button notes__start" ref={start} onClick={() => write('')}>
            <Icon name="plus" />
            {text.start}
          </button>
        )}
      </div>
      {written !== undefined && (
        <form className="notes__new" noValidate onSubmit={(event) => void add(event)}>
          <label className="visually-hidden" htmlFor="note">
            {text.label}
          </label>
          <textarea
            id="note"
            className="input"
            rows={2}
            maxLength={longest}
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- The button that was pressed is no longer there, and this is in its place.
            autoFocus={written === ''}
            aria-invalid={problem === 'blank' || undefined}
            aria-describedby={problem ? 'note-problem note-help' : 'note-help'}
            value={written}
            onChange={({ target }) => write(target.value)}
          />
          {problem && (
            <p className="question__error" id="note-problem" role="alert">
              <Icon name="alert" />
              <span>{problem === 'blank' ? text.blank : messages.confirm.failed}</span>
            </p>
          )}
          <div className="notes__do">
            <p id="note-help">{text.help}</p>
            <button type="button" className="button" onClick={close}>
              {messages.confirm.cancel}
            </button>
            <button type="submit" className="button button--primary" aria-disabled={isAdding || undefined}>
              {text.add}
            </button>
          </div>
        </form>
      )}
      {notes.length > 0 && (
        <ol className="notes__list">
          {notes.toReversed().map((note) => (
            <li key={note.id}>
              <p className="notes__who">
                <strong>{note.by ? (note.by.isYou ? text.you : note.by.name) : text.somebody}</strong>
                <time dateTime={note.at}>{longDate(new Date(note.at))}</time>
                {note.canRemove && (
                  <button
                    type="button"
                    className="link-button"
                    aria-haspopup="dialog"
                    onClick={() => setRemoving(note)}
                  >
                    {text.remove}
                    <span className="visually-hidden"> {text.which(longDate(new Date(note.at)))}</span>
                  </button>
                )}
              </p>
              <p className="notes__text">{note.text}</p>
            </li>
          ))}
        </ol>
      )}
      {removing && (
        <Confirm
          isFinal
          title={text.ask}
          detail={<span className="notes__text">{removing.text}</span>}
          action={text.remove}
          onConfirm={() => remove(removing)}
          onClose={() => setRemoving(undefined)}
        />
      )}
    </section>
  )
}
