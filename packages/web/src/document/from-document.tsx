import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import { useCreation, useOpenCollection } from '../manage/creation.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { readFile } from '../publish/definition-file.ts'
import { type Progress, readDocument } from './read-document.ts'
import type { ToReview } from './review-page.tsx'

const text = messages.fromDocument

/** What does not let it be read, and what can be done. */
interface Wrong {
  what: string
  instead?: string
}

/** To begin a form with a document: it is read in the browser, and then somebody looks at what has been understood. */
export function FromDocument() {
  const navigate = useNavigate()
  const field = useRef<HTMLInputElement>(null)
  const reading = useRef<AbortController>(undefined)
  const [name, setName] = useState('')
  const [progress, setProgress] = useState<Partial<Progress>>()
  const [wrong, setWrong] = useState<Wrong>()
  const { query } = useOpenCollection()
  const { create } = useCreation((what) => setWrong({ what }))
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
    const result = await readDocument(file, { signal, onProgress: setProgress }).catch(() => undefined)
    // Somebody has cancelled it, or has gone to another page.
    if (signal.aborted) return
    if (result && 'definition' in result) await create(() => readFile(result.definition))
    else if (result && 'understood' in result) {
      const state: ToReview = { name: file.name, understood: result.understood }
      return void navigate(`/manage/new/document${query}`, { state })
    } else setWrong(text.problems[result?.problem ?? 'broken'])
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
        {text.title}
      </h2>
      <div className="start__document">
        <p className="files__limits" id="document-limits">
          {text.limits}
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

interface StateProps {
  name: string
  isWrong?: boolean
  action?: { label: string; onClick: () => void }
  children: ReactNode
}

const FileState = ({ name, isWrong, action, children }: StateProps) => (
  <div className={`file${isWrong ? ' file--wrong' : ''}`}>
    <Icon name={isWrong ? 'alert' : 'sheet'} />
    <span className="file__name">{name}</span>
    <span className="file__state">{children}</span>
    {action && (
      <span className="file__actions">
        <button type="button" className="link-button" onClick={action.onClick}>
          {action.label}
        </button>
      </span>
    )}
  </div>
)

/** A file that is dropped anywhere in the page. It returns whether there is one over it. */
function useDropped(onDrop: (file: File) => void): boolean {
  const [isOver, setIsOver] = useState(false)
  const drop = useEffectEvent(onDrop)
  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      setIsOver(true)
    }
    const leave = ({ relatedTarget }: DragEvent) => relatedTarget ?? setIsOver(false)
    const dropped = (event: DragEvent) => {
      const file = event.dataTransfer?.files[0]
      setIsOver(false)
      // The field of the definitions takes its own ones.
      if (!file || event.defaultPrevented || event.target instanceof HTMLInputElement) return
      event.preventDefault()
      drop(file)
    }
    addEventListener('dragover', over)
    addEventListener('dragleave', leave)
    addEventListener('drop', dropped)
    return () => {
      removeEventListener('dragover', over)
      removeEventListener('dragleave', leave)
      removeEventListener('drop', dropped)
    }
  }, [])
  return isOver
}
