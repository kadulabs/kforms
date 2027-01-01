import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { FileState, useDropped } from './choose-file.tsx'
import type { Progress } from './read-document.ts'

const text = messages.fromDocument

/** What does not let a document be read, and what can be done. */
export interface Wrong {
  what: string
  instead?: string
}

interface Props {
  title: string
  /** What it can be, and what is taken from it. */
  limits: string
  /** What is done with the one that somebody chooses. It returns what is wrong with it. */
  onRead: (
    file: File,
    options: { signal: AbortSignal; onProgress: (progress: Progress) => void },
  ) => Promise<Wrong | undefined>
}

/** To choose a document, or drop it. While it is read, how it goes. */
export function DocumentField({ title, limits, onRead }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const reading = useRef<AbortController>(undefined)
  const [name, setName] = useState('')
  const [progress, setProgress] = useState<Partial<Progress>>()
  const [wrong, setWrong] = useState<Wrong>()
  useEffect(() => () => reading.current?.abort(), [])

  /** The field is not there while something is read: whoever was in it goes on in it. */
  const stop = () => {
    flushSync(() => setProgress(undefined))
    if (document.activeElement === document.body) field.current?.focus()
  }
  const read = async (file: File | undefined) => {
    if (!file || progress) return
    const { signal } = (reading.current = new AbortController())
    setName(file.name)
    setWrong(undefined)
    setProgress({})
    const found = await onRead(file, { signal, onProgress: setProgress }).catch(() => text.problems.broken)
    // Somebody has cancelled it, or has gone to another page.
    if (signal.aborted) return
    setWrong(found)
    stop()
  }
  const cancel = () => {
    reading.current?.abort()
    stop()
  }
  const isOver = useDropped((file) => void read(file))

  return (
    <section className="block block--short" aria-labelledby="document-title">
      <h2 className="block__title" id="document-title">
        {title}
      </h2>
      <div className="start__document">
        <p className="files__limits" id="document-limits">
          {limits}
        </p>
        <p className="visually-hidden" role="status">
          {progress && text.reading(name)}
        </p>
        <div role="alert">
          {wrong && (
            <div className="start__wrong">
              <FileState name={name} isWrong>
                <span className="visually-hidden">{text.error}</span> {wrong.what}
              </FileState>
              {wrong.instead && <p className="start__instead">{wrong.instead}</p>}
            </div>
          )}
        </div>
        {progress ? (
          <FileState name={name} action={{ label: text.cancel, onClick: cancel }}>
            {progress.pages ? text.page(progress.page!, progress.pages) : text.opening}
            <progress
              className="file__bar"
              max={100}
              aria-label={text.reading(name)}
              {...(progress.pages && { value: Math.round((100 * progress.page!) / progress.pages) })}
            />
          </FileState>
        ) : (
          <label className={`files__add${isOver ? ' files__add--over' : ''}`}>
            <input
              ref={field}
              className="visually-hidden"
              type="file"
              id="document"
              accept=".docx,.pdf"
              aria-labelledby="document-title document-choose"
              aria-describedby="document-limits"
              aria-invalid={!!wrong || undefined}
              onChange={({ target }) => {
                void read(target.files?.[0])
                // To choose the same one again is also a change.
                target.value = ''
              }}
            />
            <span className="button" id="document-choose">
              <Icon name="attach" />
              {wrong ? text.chooseAnother : text.choose}
            </span>
            <span className="files__or">{isOver ? text.drop : text.orDrop}</span>
          </label>
        )}
      </div>
    </section>
  )
}
