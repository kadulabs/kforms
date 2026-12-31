import type { PublishedForm, Receipt } from '@kforms/api'
import { useEffect, useRef } from 'react'
import { Link, Navigate, useLoaderData, useLocation } from 'react-router'
import { messages } from '../messages.ts'
import { Footer, useInstitution } from '../pages/parts.tsx'
import { longDate } from '../when.ts'
import { Contact } from './form-card.tsx'

const text = messages.sent

/** The number of what was sent. It is only in the history of this browser: a link that is shared does not have it. */
export function SentPage() {
  const institution = useInstitution()
  const { slug, form } = useLoaderData<PublishedForm>()
  const receipt = (useLocation().state as { receipt?: Receipt } | null)?.receipt
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  if (!receipt) return <Navigate to={`/${slug}`} replace />

  return (
    <div className="layout" lang={form.language}>
      <title>{`${text.title} · ${form.title} · ${institution}`}</title>
      <header className="layout__side layout__side--form">
        <Link className="identity identity--small" to="/">
          {institution}
        </Link>
        <div className="form-intro">
          <h1>{form.title}</h1>
        </div>
      </header>
      <div className="layout__main">
        <main className="page page--form">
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
              <Link className="button" to="/">
                {text.goHome}
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}
