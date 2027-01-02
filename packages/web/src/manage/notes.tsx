import type { ManagedSubmission, Note } from '@kaduforms/api'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRevalidator } from 'react-router'
import { addNote, removeNote, statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useWriting, Writing } from '../pages/writing.tsx'
import { longDate } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { longest } from './giving.tsx'

const text = messages.notes

/** What who sees the submissions writes down of one of them. Who has sent it never reads it. */
export function Notes({ number, notes }: Pick<ManagedSubmission, 'number' | 'notes'>) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  /** Nothing if none is being written. */
  const [written, write] = useWriting(`notes/${slug}/${number}`)
  const [removing, setRemoving] = useState<Note>()
  const start = useRef<HTMLButtonElement>(null)

  const close = () => {
    flushSync(() => write(undefined))
    start.current?.focus()
  }
  const add = async (next: string) => {
    await addNote(slug, number, next)
    await revalidate()
    return undefined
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
        <Writing
          id="note"
          text={{ ...text, cancel: messages.confirm.cancel, failed: messages.confirm.failed }}
          longest={longest}
          written={written}
          onWrite={write}
          onAdd={add}
          onClose={close}
        />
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
