import { longestRequestMessage, type ManagedSubmission, type RequestMessage } from '@kaduforms/api'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRevalidator } from 'react-router'
import { filesReceived, settleMessages, writeMessage } from '../api.ts'
import { messages } from '../messages.ts'
import { FileList } from '../pages/answer-parts.tsx'
import { Icon } from '../pages/parts.tsx'
import { useWriting, Writing } from '../pages/writing.tsx'
import { longDate } from '../when.ts'
import { useManagedForm } from './form-layout.tsx'
import { Lost } from './received-email.tsx'
import { SavedTexts } from './saved-texts.tsx'

const text = messages.conversation

type Props = Pick<ManagedSubmission, 'number' | 'person' | 'sender' | 'deliveredTo'> & {
  request: NonNullable<ManagedSubmission['request']>
}

/** What who reviews a request and who has sent it write to each other. */
export function Conversation({ number, person, sender, deliveredTo, request }: Props) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const { messages: said, reader, email, isUnanswered = false, takesEmail = false } = request
  const [written, write] = useWriting(`messages/${slug}/${number}`)
  const [notice, setNotice] = useState<string>()
  const start = useRef<HTMLButtonElement>(null)
  const last = said.at(-1)?.id
  const close = () => {
    flushSync(() => write(undefined))
    start.current?.focus()
  }
  const send = async (next: string) => {
    const isDone = await writeMessage(slug, number, next, last)
    setNotice(undefined)
    await revalidate()
    return isDone ? undefined : text.hasChanged
  }
  const settle = async () => {
    setNotice(undefined)
    const isDone = await settleMessages(slug, number, last).catch(() => undefined)
    await revalidate()
    flushSync(() =>
      setNotice(isDone ? undefined : isDone === undefined ? messages.confirm.failed : text.isNew),
    )
    // What was pressed is no longer there.
    start.current?.focus()
  }
  const name = person?.name ?? sender?.name ?? sender?.email ?? deliveredTo ?? text.sender
  const isReachable = reader !== 'nobody'
  if (!isReachable && said.length === 0) return null
  return (
    <section className="block notes" aria-labelledby="messages">
      <div className="block__bar">
        <h3 className="block__title" id="messages">
          {text.title}
        </h3>
        {written === undefined && isReachable && (
          <button type="button" className="link-button notes__start" ref={start} onClick={() => write('')}>
            <Icon name="pencil" />
            {isUnanswered ? text.answer : text.start}
          </button>
        )}
      </div>
      {isUnanswered && (
        <p className="notes__waiting">
          <span>
            <Icon name="email" />
            {text.waiting}
          </span>
          <button type="button" className="link-button" onClick={() => void settle()}>
            {text.settle}
          </button>
        </p>
      )}
      {notice && (
        <p className="question__error notes__problem" role="alert">
          <Icon name="alert" />
          <span>{notice}</span>
        </p>
      )}
      {written !== undefined && (
        <Writing
          id="message"
          text={{
            ...text.writing,
            help: email
              ? text.byEmail(email, takesEmail)
              : reader === 'account'
                ? text.inAccount
                : text.inLink,
            cancel: messages.confirm.cancel,
            failed: messages.confirm.failed,
          }}
          longest={longestRequestMessage}
          rows={4}
          more={
            <SavedTexts field="message" written={written} longest={longestRequestMessage} onWrite={write} />
          }
          written={written}
          onWrite={write}
          onAdd={send}
          onClose={close}
        />
      )}
      {said.length > 0 && (
        <ol className="notes__list">
          {said.toReversed().map((message) => (
            <li key={message.id}>
              <One message={message} name={name} filesAt={filesReceived(slug, number)} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

interface OneProps {
  message: RequestMessage
  /** Of who has sent the request. */
  name: string
  filesAt: string
}

function One({ message, name, filesAt }: OneProps) {
  const { at, text: written, isOfUnit, by, sending, failure, arrivedAs, email } = message
  const who = isOfUnit ? (by ? (by.isYou ? messages.notes.you : by.name) : messages.notes.somebody) : name
  const how = email
    ? email.from
      ? text.fromAnother(email.from)
      : text.arrivedByEmail
    : sending && sending !== 'failed' && text.sending[sending]
  return (
    <>
      <p className="notes__who">
        <strong>{who}</strong>
        <time dateTime={at}>{longDate(new Date(at))}</time>
        {how && <span>{how}</span>}
        {arrivedAs && <span>{text.arrivedAs(arrivedAs)}</span>}
        {email?.original && (
          <a className="link-button" href={`${filesAt}/${email.original}`} download>
            {messages.byEmail.received.original}
          </a>
        )}
      </p>
      <p className="notes__text">{written || messages.byEmail.received.noText}</p>
      {failure && (
        <p className="notes__failed">
          <Icon name="alert" />
          <span>{text.failed(messages.invitations.failures[failure])}</span>
        </p>
      )}
      {email && email.files.length > 0 && <FileList files={email.files} at={filesAt} />}
      {email && <Lost files={email.lost} isInOriginal={Boolean(email.original)} />}
    </>
  )
}
