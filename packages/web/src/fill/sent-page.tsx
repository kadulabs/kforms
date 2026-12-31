import type { Receipt } from '@kforms/api'
import type { Form } from '@kforms/core'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLoaderData, useLocation, useParams } from 'react-router'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { longDate } from '../when.ts'
import { type Trial, trialAddress } from './filling.ts'
import type { Opened } from './form-page.tsx'
import { Contact } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'
import { findJustSent, forgetJustSent, type JustSent } from './just-sent.ts'
import { LongText } from './rich-text.tsx'

const text = messages.sent

/** The number of what was sent. The form may have been closed since then. */
export function SentPage() {
  const { form: found } = useLoaderData<Opened>()
  return <Sent form={'form' in found ? found.form : found} address={`/${found.slug}`} isTrial={false} />
}

export function TrialSentPage() {
  const { form } = useLoaderData<Trial>()
  return <Sent form={form} address={trialAddress(useParams().slug!)} isTrial />
}

interface Props {
  form: Pick<Form, 'language' | 'title' | 'contact'>
  address: string
  isTrial: boolean
}

function Sent({ form, address, isTrial }: Props) {
  // It is only in the history of this browser: a link that is shared does not have it.
  const receipt = (useLocation().state as { receipt?: Receipt } | null)?.receipt
  const sent = useJustSent(receipt?.number)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  if (!receipt) return <Navigate to={address} replace />

  const { number, submittedAt, message, offersAnother, isNamed, canChange, copyTo, isTimeOver } = receipt
  const title = isTimeOver ? text.timeOver.title : text.title
  return (
    <FormFrame
      form={form}
      part={title}
      isTrial={isTrial}
      side={
        <div className="form-intro">
          <h1>{form.title}</h1>
        </div>
      }
    >
      <div className="block block--fit receipt">
        <h2 ref={heading} tabIndex={-1}>
          <svg className="receipt__mark" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8" />
            <path d={isTimeOver ? 'M10 5.5V10l3 2' : 'm6.5 10.2 2.4 2.4 4.6-5'} />
          </svg>
          {title}
        </h2>
        {isTimeOver && <p className="receipt__message">{text.timeOver.detail}</p>}
        {message && <LongText className="receipt__message" text={message} />}
        <dl className="receipt__facts">
          <div>
            <dt>{text.number}</dt>
            <dd className="receipt__number">{number}</dd>
          </div>
          <div>
            <dt>{text.when}</dt>
            <dd>
              <time dateTime={submittedAt}>{longDate(new Date(submittedAt))}</time>
            </dd>
          </div>
          {form.contact?.trim() && (
            <div>
              <dt>{messages.fill.contact}</dt>
              <dd>
                <Contact contact={form.contact} />
              </dd>
            </div>
          )}
        </dl>
        <p className="receipt__note">
          {isNamed ? (
            <>
              {text.own.start}{' '}
              {isTrial ? messages.own.title : <Link to={`/sent/${number}`}>{messages.own.title}</Link>},{' '}
              {canChange ? text.own.change : text.own.read}
            </>
          ) : sent ? (
            text.noteWithAnswers
          ) : (
            text.note
          )}{' '}
          {copyTo && text.copy(copyTo)}
        </p>
        <div className="receipt__actions">
          <button type="button" className="button button--primary" onClick={() => print()}>
            {text.print}
          </button>
          <Next address={address} isTrial={isTrial} offersAnother={offersAnother} />
        </div>
      </div>
      {sent && (
        <div className="only-printed">
          <AnswerPages {...sent} />
        </div>
      )}
    </FormFrame>
  )
}

function Next({ address, isTrial, offersAnother }: Omit<Props, 'form'> & { offersAnother: boolean }) {
  const [to, label] = offersAnother
    ? [address, text.another]
    : isTrial
      ? [address, text.again]
      : ['/', text.goHome]
  return (
    <Link className="button" to={to}>
      {label}
    </Link>
  )
}

/** What was sent with that number, while the page is not left. */
function useJustSent(number: string | undefined): JustSent | undefined {
  const [sent, setSent] = useState(() => findJustSent(number))
  useEffect(() => {
    // To go back to a page that was left, the browser can keep it whole.
    const leave = () => setSent(undefined)
    addEventListener('pagehide', leave)
    return () => {
      removeEventListener('pagehide', leave)
      forgetJustSent()
    }
  }, [])
  return sent
}
