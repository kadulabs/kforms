import { longestSavedName, longestSavedText, type SavedText } from '@kaduforms/api'
import { type KeyboardEvent, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { getSavedTexts, removeSavedText, saveText } from '../api.ts'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.savedTexts

interface Props {
  /** The identifier of the field where they go. */
  field: string
  written: string
  longest: number
  onWrite: (next: string) => void
}

/** Under a field: what the unit writes again and again, to use it here, and to keep what has been written. */
export function SavedTexts({ field, written, longest, onWrite }: Props) {
  const { slug } = useManagedForm()
  const id = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [texts, setTexts] = useState<SavedText[]>()
  const [name, setName] = useState('')
  const [said, setSaid] = useState<{ text: string; isProblem?: true; removed?: SavedText }>()
  const line = useRef<HTMLDivElement>(null)
  const naming = useRef<HTMLInputElement>(null)
  const open = async () => {
    setSaid(undefined)
    setIsOpen(!isOpen)
    if (isOpen) return
    try {
      setTexts(await getSavedTexts(slug))
    } catch {
      setSaid({ text: messages.confirm.failed, isProblem: true })
    }
  }
  const use = (one: SavedText) => {
    const next = written.trim() ? `${written.trimEnd()}\n\n${one.text}` : one.text
    if (next.length > longest) return setSaid({ text: text.doesNotFit, isProblem: true })
    flushSync(() => {
      onWrite(next)
      setIsOpen(false)
    })
    const box = document.getElementById(field) as HTMLTextAreaElement
    box.focus()
    box.setSelectionRange(next.length, next.length)
  }
  const keep = async (one: Pick<SavedText, 'name' | 'text'>) => {
    try {
      const done = await saveText(slug, one)
      if (typeof done === 'string') return setSaid({ text: text.problems[done], isProblem: true })
      setTexts(done)
      setName('')
      setSaid({ text: text.saved(one.name.trim()) })
    } catch {
      setSaid({ text: messages.confirm.failed, isProblem: true })
    }
  }
  const save = () => {
    if (name.trim()) return keep({ name, text: written })
    setSaid({ text: text.noName, isProblem: true })
    naming.current?.focus()
  }
  const remove = async (one: SavedText) => {
    try {
      setTexts(await removeSavedText(slug, one.id))
      flushSync(() => setSaid({ text: text.removed(one.name), removed: one }))
      // The button that was pressed is no longer there.
      line.current?.querySelector('button')?.focus()
    } catch {
      setSaid({ text: messages.confirm.failed, isProblem: true })
    }
  }
  const press = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    // It is inside what is being written, and that is not what is sent.
    event.preventDefault()
    void save()
  }
  const isThere = texts?.some((one) => one.name.toLowerCase() === name.trim().toLowerCase())
  const isTooLong = written.trim().length > longestSavedText
  return (
    <div className="phrases">
      <button
        type="button"
        className="link-button phrases__open"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        onClick={() => void open()}
      >
        <Icon name="list" />
        {text.title}
      </button>
      {isOpen && (
        <div className="phrases__panel" id={id} role="group" aria-label={text.title}>
          {texts?.length === 0 && <p className="phrases__none">{text.none}</p>}
          {texts && texts.length > 0 && (
            <ul className="phrases__list">
              {texts.map((one) => (
                <li key={one.id}>
                  <button type="button" className="phrases__one" onClick={() => use(one)}>
                    <strong>{one.name}</strong>
                    <span>{one.text}</span>
                  </button>
                  {one.isYours && (
                    <IconButton
                      icon="remove"
                      label={text.remove}
                      longLabel={text.removeOne(one.name)}
                      onPress={() => void remove(one)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          <div role="status" className="phrases__said" ref={line}>
            {said && (
              <p className={said.isProblem && 'question__error'}>
                {said.isProblem && <Icon name="alert" />}
                <span>{said.text}</span>
                {said.removed && (
                  <button type="button" className="link-button" onClick={() => void keep(said.removed!)}>
                    {messages.members.undo}
                  </button>
                )}
              </p>
            )}
          </div>
          {texts && written.trim() && (
            <div className="phrases__new">
              <label htmlFor={`${id}-name`}>{text.keep}</label>
              {isTooLong ? (
                <p className="phrases__help">{text.tooLong(longestSavedText)}</p>
              ) : (
                <>
                  <div className="phrases__name">
                    <input
                      id={`${id}-name`}
                      className="input"
                      ref={naming}
                      maxLength={longestSavedName}
                      placeholder={text.example}
                      aria-describedby={`${id}-help`}
                      value={name}
                      onChange={({ target }) => setName(target.value)}
                      onKeyDown={press}
                    />
                    <button type="button" className="button" onClick={() => void save()}>
                      {isThere ? text.change : text.save}
                    </button>
                  </div>
                  <p className="phrases__help" id={`${id}-help`}>
                    {isThere ? text.isThere : text.help}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
