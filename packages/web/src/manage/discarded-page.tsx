import type { DiscardedEmail, DiscardedEmails } from '@kaduforms/api'
import { useState } from 'react'
import { Link, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { statusOf, submitDiscarded } from '../api.ts'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { longDate } from '../when.ts'
import { useManagedForm } from './form-layout.tsx'
import { NoticeLine, sayNext, useNotice } from './notice-line.tsx'
import { Lost } from './received-email.tsx'

const text = messages.byEmail.discarded

/** What has arrived by email and did not look like a request, in case some of them was. */
export function DiscardedPage() {
  const institution = useInstitution()
  const { slug, title, isRequest } = useManagedForm()
  const { emails, total, days } = useLoaderData<DiscardedEmails>()
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useNotice()
  const [doing, setDoing] = useState<string>()
  const submit = async ({ id, answersTo }: DiscardedEmail) => {
    if (doing) return
    setDoing(id)
    try {
      const { number } = await submitDiscarded(slug, id)
      sayNext({ text: answersTo ? text.added : text.done })
      await navigate(`/manage/${slug}/submissions/${number}`)
    } catch (error) {
      const isGone = statusOf(error) === 404
      if (isGone) await revalidate()
      setNotice({ text: isGone ? text.gone : messages.confirm.failed, isProblem: true })
      setDoing(undefined)
    }
  }
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}`}>
        <Icon name="back" />
        {messages.submission.back}
      </Link>
      <h2 className="toolbar__title">{text.title}</h2>
      <p className="page__text">{text.detail(days)}</p>
      <NoticeLine notice={notice} />
      {emails.length === 0 ? (
        <div className="block">
          <EmptyMessage icon="email" {...text.none} />
        </div>
      ) : (
        <ol className="block block--short notes__list discarded">
          {emails.map((email) => (
            <li key={email.id}>
              <One
                email={email}
                isDoing={doing === email.id}
                {...(isRequest && { onSubmit: () => void submit(email) })}
              />
            </li>
          ))}
        </ol>
      )}
      {total > emails.length && <p className="list-note">{text.others(emails.length, total)}</p>}
    </main>
  )
}

interface OneProps {
  email: DiscardedEmail
  isDoing: boolean
  /** Nothing if the form no longer receives requests. */
  onSubmit?: () => void
}

function One({ email, isDoing, onSubmit }: OneProps) {
  const { id, at, from, subject, text: written, files, lost, why, answersTo } = email
  return (
    <>
      <p className="notes__who">
        <strong>{from ? (from.name ?? from.address) : text.nobody}</strong>
        {from?.name && <span>{from.address}</span>}
        <time dateTime={at}>{longDate(new Date(at))}</time>
      </p>
      <p className="discarded__why">{text.why[why]}</p>
      <details className="fold">
        <summary>
          <strong id={`subject-${id}`}>{subject || messages.byEmail.received.noSubject}</strong>
          <Icon name="menu" />
        </summary>
        <p className="notes__text">{written || messages.byEmail.received.noText}</p>
      </details>
      {files.length > 0 && <p className="discarded__files">{text.files(files)}</p>}
      <Lost files={lost} />
      {onSubmit && (
        <button
          type="button"
          className="link-button"
          id={`submit-${id}`}
          aria-labelledby={`submit-${id} subject-${id}`}
          aria-disabled={isDoing || undefined}
          onClick={onSubmit}
        >
          {answersTo ? text.add(answersTo) : text.submit}
        </button>
      )}
    </>
  )
}
