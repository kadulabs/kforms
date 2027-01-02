import { type AnsweredForm, longestRequestMessage } from '@kaduforms/api'
import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { useRevalidator } from 'react-router'
import { writeToUnit } from '../api.ts'
import { Icon } from '../pages/parts.tsx'
import { useWriting, Writing } from '../pages/writing.tsx'
import { longDate } from '../when.ts'
import { useLang, useTranslated, useWords } from '../words/reading-in.tsx'

type Props = Pick<AnsweredForm, 'messages' | 'canWrite' | 'form'> & { address: string }

/** What who reviews a request has written to who sent it, and what this one answers. */
export function OwnMessages({ messages = [], canWrite = false, form: whole, address }: Props) {
  const words = useWords()
  const { messages: text } = words.own
  const { responsible } = useTranslated(whole)
  const langOf = useLang()
  const { revalidate } = useRevalidator()
  const [written, write] = useWriting(address)
  const start = useRef<HTMLButtonElement>(null)
  if (messages.length === 0 && !canWrite) return null
  const close = () => {
    flushSync(() => write(undefined))
    start.current?.focus()
  }
  const send = async (next: string) => {
    const problem = await writeToUnit(address, next, messages.at(-1)?.id)
    await revalidate()
    return problem && text.problems[problem]
  }
  const unit = responsible?.trim()
  const listed = new Intl.ListFormat(words.language)
  return (
    <section className="block notes" aria-labelledby="messages">
      <div className="block__bar">
        <h2 className="block__title" id="messages">
          {text.title}
        </h2>
        {canWrite && written === undefined && (
          <button type="button" className="link-button notes__start" ref={start} onClick={() => write('')}>
            <Icon name="pencil" />
            {messages.length > 0 ? text.answer : text.start}
          </button>
        )}
      </div>
      {written !== undefined && (
        <Writing
          id="message"
          text={text.writing}
          longest={longestRequestMessage}
          rows={4}
          written={written}
          onWrite={write}
          onAdd={send}
          onClose={close}
        />
      )}
      {messages.length > 0 && (
        <ol className="notes__list">
          {messages.toReversed().map(({ id, at, text: said, isYours, from, arrivedAs, files = [] }) => (
            <li key={id}>
              <p className="notes__who">
                <strong lang={isYours || !unit ? undefined : langOf(unit)}>
                  {isYours ? text.you : (unit ?? text.unit)}
                </strong>
                <time dateTime={at}>{longDate(new Date(at), words)}</time>
                {from && <span>{text.from(from)}</span>}
                {arrivedAs && <span>{text.arrivedAs(arrivedAs)}</span>}
              </p>
              {said && <p className="notes__text">{said}</p>}
              {files.length > 0 && <p className="notes__files">{text.files(listed.format(files))}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
