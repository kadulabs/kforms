import type { PublishedForm, Receipt, RefusedForm } from '@kforms/api'
import type { Form } from '@kforms/core'
import { useEffect, useRef } from 'react'
import { Link, Navigate, useLoaderData, useLocation, useParams } from 'react-router'
import { messages } from '../messages.ts'
import { longDate } from '../when.ts'
import { asTrial, forReal, type Trial } from './filling.ts'
import { Contact } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'

const text = messages.sent

/** The number of what was sent. The form may have been closed since then. */
export function SentPage() {
  const found = useLoaderData<PublishedForm | RefusedForm>()
  return <Sent form={'form' in found ? found.form : found} {...forReal(found.slug)} />
}

export function TrialSentPage() {
  return <Sent form={useLoaderData<Trial>().form} {...asTrial(useParams().slug!)} />
}

interface Props {
  form: Pick<Form, 'language' | 'title' | 'contact'>
  address: string
  isTrial: boolean
}

function Sent({ form, address, isTrial }: Props) {
  // It is only in the history of this browser: a link that is shared does not have it.
  const receipt = (useLocation().state as { receipt?: Receipt } | null)?.receipt
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  if (!receipt) return <Navigate to={address} replace />

  return (
    <FormFrame
      form={form}
      part={text.title}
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
            <path d="m6.5 10.2 2.4 2.4 4.6-5" />
          </svg>
          {text.title}
        </h2>
        <dl className="receipt__facts">
          <div>
            <dt>{text.number}</dt>
            <dd className="receipt__number">{receipt.number}</dd>
          </div>
          <div>
            <dt>{text.when}</dt>
            <dd>
              <time dateTime={receipt.submittedAt}>{longDate(new Date(receipt.submittedAt))}</time>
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
        <p className="receipt__note">{text.note}</p>
        <div className="receipt__actions">
          <button type="button" className="button button--primary" onClick={() => print()}>
            {text.print}
          </button>
          <Link className="button" to={isTrial ? address : '/'}>
            {isTrial ? text.again : text.goHome}
          </Link>
        </div>
      </div>
    </FormFrame>
  )
}
