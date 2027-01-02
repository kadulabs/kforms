import type { Mailing, MailingProposal } from '@kaduforms/api'
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { type Sample, statusOf } from '../api.ts'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'

const { mailing: text } = messages.invitations
const longestSubject = 200
const longestMessage = 3000

interface Props {
  sample: Sample
  proposal: Pick<MailingProposal, 'from' | 'subject' | 'message'>
  title: string
  back: { to: string; text: string }
  /** To whom. */
  children: ReactNode
  /** What already goes in the email, apart from the message. */
  help?: string
  /** What its button says. */
  action: string
  /** It cannot be sent as it is. What is wrong is already said. */
  isOff?: boolean
  /** What goes beside the button. */
  note?: string
  /** Whether it can be asked. If something is wrong, it is said there. */
  onAsk?: () => Promise<boolean>
  question: { title: string; detail: string }
  onSend: (mailing: Mailing) => Promise<void>
}

/** What is said in an email, how it is going to be received, and the question before sending it. */
export function MailingForm({
  sample,
  proposal,
  title,
  back,
  children,
  help = text.messageHelp,
  action,
  isOff = false,
  note,
  onAsk = async () => true,
  question,
  onSend,
}: Props) {
  const institution = useInstitution()
  const form = useManagedForm()
  const [subject, setSubject] = useState(proposal.subject)
  const [message, setMessage] = useState(proposal.message)
  const [status, setStatus] = useState<'checking' | 'failed' | 'asking'>()
  const [isMissing, setIsMissing] = useState(false)
  const subjectField = useRef<HTMLInputElement>(null)
  const mailing = { subject: subject.trim(), message: message.trim() }
  /** Without a subject, it would seem that something has failed. */
  const hasSubject = () => {
    setIsMissing(mailing.subject === '')
    if (mailing.subject === '') subjectField.current?.focus()
    return mailing.subject !== ''
  }
  const ask = async (event: FormEvent) => {
    event.preventDefault()
    if (isOff || status === 'checking') return
    setStatus('checking')
    try {
      const canBeSent = await onAsk()
      setStatus(canBeSent && hasSubject() ? 'asking' : undefined)
    } catch {
      setStatus('failed')
    }
  }
  return (
    <main className="page page--list">
      <title>{`${title} · ${form.title} · ${institution}`}</title>
      <Link className="back" to={back.to}>
        <Icon name="back" />
        {back.text}
      </Link>
      <div className="toolbar">
        <h2 className="toolbar__title">{title}</h2>
      </div>
      <form className="invite" noValidate onSubmit={(event) => void ask(event)}>
        <section className="block" aria-labelledby="who">
          <h3 className="block__title" id="who">
            {text.who}
          </h3>
          {children}
        </section>
        <section className="block" aria-labelledby="what">
          <h3 className="block__title" id="what">
            {text.what}
          </h3>
          <div className="props">
            <div className="prop">
              <label className="question__label" htmlFor="subject">
                {text.subject}
              </label>
              <input
                ref={subjectField}
                className="input"
                id="subject"
                type="text"
                autoComplete="off"
                maxLength={longestSubject}
                value={subject}
                aria-invalid={isMissing || undefined}
                aria-describedby={isMissing ? 'subject-problem' : undefined}
                onChange={({ target }) => {
                  setSubject(target.value)
                  setIsMissing(false)
                }}
              />
              {isMissing && <FieldProblem id="subject-problem">{text.noSubject}</FieldProblem>}
            </div>
            <div className="prop">
              <label className="question__label" htmlFor="message">
                {text.message}
              </label>
              <textarea
                className="input invite__letter"
                id="message"
                rows={8}
                maxLength={longestMessage}
                value={message}
                aria-describedby="message-help"
                onChange={({ target }) => setMessage(target.value)}
              />
              <p className="prop__help" id="message-help">
                {help}
              </p>
            </div>
          </div>
        </section>
        <Received
          // With another one, what is being written has to go in its page again.
          key={sample.address}
          sample={sample}
          from={proposal.from}
          mailing={mailing}
          hasSubject={hasSubject}
        />
        <div>
          <div role="alert">
            {status === 'failed' && <p className="notice notice--problem">{messages.confirm.failed}</p>}
          </div>
          <div className="invite__send">
            <button
              type="submit"
              className="button button--primary"
              aria-haspopup="dialog"
              aria-disabled={isOff || status === 'checking' || undefined}
            >
              <Icon name="email" />
              {action}
            </button>
            {note && <p>{note}</p>}
          </div>
        </div>
      </form>
      {status === 'asking' && (
        <Confirm
          startsAtCancel
          title={question.title}
          detail={question.detail}
          action={text.send}
          onConfirm={() => onSend(mailing)}
          onClose={() => setStatus(undefined)}
        />
      )}
    </main>
  )
}

export const FieldProblem = ({ id, children }: { id: string; children: string }) => (
  <p className="question__error" id={id}>
    <Icon name="alert" />
    <span>
      <span className="visually-hidden">{messages.fill.error}</span> {children}
    </span>
  </p>
)

interface ReceivedProps {
  sample: Sample
  from: string
  mailing: Mailing
  hasSubject: () => boolean
}

/** It is the same page that is sent, with what is being written now. */
function Received({ sample, from, mailing, hasSubject }: ReceivedProps) {
  const { subject, message } = mailing
  const frame = useRef<HTMLIFrameElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  useEffect(() => {
    const email = frame.current?.contentDocument
    const written = email?.getElementById('message')
    if (!isLoaded || !email || !written) return
    written.style.whiteSpace = 'pre-line'
    written.textContent = message
    // They are the ones of an example, and lead to nowhere.
    for (const link of email.querySelectorAll('a')) link.removeAttribute('href')
  }, [isLoaded, message])
  // All of it is seen, without another bar to move it. In a narrow window, it would be too long.
  useEffect(() => {
    const [shown, body] = [frame.current, frame.current?.contentDocument?.body]
    if (!isLoaded || !shown || !body) return undefined
    const observer = new ResizeObserver(() => shown.style.setProperty('--height', `${body.offsetHeight}px`))
    observer.observe(body)
    return () => observer.disconnect()
  }, [isLoaded])
  return (
    <section className="block invite__mail" aria-labelledby="mail">
      <Trial sample={sample} mailing={mailing} hasSubject={hasSubject} />
      <dl className="invite__head">
        <div>
          <dt>{text.from}</dt>
          <dd>{from}</dd>
        </div>
        <div>
          <dt>{text.subject}</dt>
          <dd>{subject}</dd>
        </div>
      </dl>
      <iframe
        ref={frame}
        className="invite__frame"
        src={sample.address}
        title={text.asReceived}
        // What is inside runs nothing. This page writes in it.
        sandbox="allow-same-origin"
        onLoad={() => setIsLoaded(true)}
      />
    </section>
  )
}

/** To receive it before anybody else. */
function Trial({ sample, mailing, hasSubject }: Omit<ReceivedProps, 'from'>) {
  const { trial } = text
  const [result, setResult] = useState<{ to: string } | { problem: string }>()
  const [isSending, setIsSending] = useState(false)
  const send = async () => {
    if (isSending || !hasSubject()) return
    setIsSending(true)
    setResult(undefined)
    try {
      setResult(await sample.send(mailing))
    } catch (error) {
      const status = statusOf(error)
      setResult({ problem: status === 409 ? trial.noAddress : status === 429 ? trial.wait : trial.failed })
    } finally {
      setIsSending(false)
    }
  }
  return (
    <>
      <div className="block__bar">
        <h3 className="block__title" id="mail">
          {text.sample}
        </h3>
        <button
          type="button"
          className="link-button"
          aria-disabled={isSending || undefined}
          onClick={() => void send()}
        >
          {isSending ? trial.sending : trial.send}
        </button>
      </div>
      <div role="status">
        {result &&
          ('to' in result ? (
            <p className="invite__tried">
              <Icon name="check" />
              <span>{trial.sent(result.to)}</span>
            </p>
          ) : (
            <p className="notice notice--problem">{result.problem}</p>
          ))}
      </div>
    </>
  )
}
