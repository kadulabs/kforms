import type { AnsweredForm, ChangeReceipt } from '@kforms/api'
import type { Answers } from '@kforms/core'
import { useEffect, useRef } from 'react'
import { Link, useLoaderData, useLocation } from 'react-router'
import { filesOfSubmission } from '../api.ts'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { deadline, longDate } from '../when.ts'

const text = messages.own

/** One of them, as it was answered. */
export function OwnSubmissionPage() {
  const institution = useInstitution()
  const { number, submittedAt, changedAt, changes, closesAt, form, answers } = useLoaderData<AnsweredForm>()
  return (
    <main className="page page--form" lang={form.language}>
      <title>{`${form.title} · ${number} · ${institution}`}</title>
      <Link className="back" to="/sent">
        <Icon name="back" />
        {text.title}
      </Link>
      <JustChanged />
      <div className="submission-head submission-head--own">
        <h1>{form.title}</h1>
        <div className="submission-head__actions">
          {changes === 'open' && (
            <Link className="button" to="change">
              {text.change}
            </Link>
          )}
          <button type="button" className="button" onClick={() => print()}>
            <Icon name="print" />
            {messages.submission.print}
          </button>
        </div>
        <p>
          <strong className="submission-head__number">{number}</strong>
          <time dateTime={submittedAt}>{longDate(new Date(submittedAt))}</time>
          {changedAt && <time dateTime={changedAt}>{text.changedAt(longDate(new Date(changedAt)))}</time>}
        </p>
        {changes !== 'never' && (
          <p className="submission-head__until">
            {changes === 'over'
              ? `${text.changes.over}.`
              : closesAt && text.changeUntil(`el ${deadline(new Date(closesAt))}`)}
          </p>
        )}
      </div>
      <AnswerPages form={form} answers={answers as Answers} filesAt={filesOfSubmission(number)} level={2} />
    </main>
  )
}

/** For who comes from changing it. */
function JustChanged() {
  const receipt = (useLocation().state as { change?: ChangeReceipt } | null)?.change
  const notice = useRef<HTMLParagraphElement>(null)
  useEffect(() => notice.current?.focus({ preventScroll: true }), [])
  if (!receipt) return null
  return (
    <p ref={notice} tabIndex={-1} className="notice">
      {text.justChanged} {receipt.copyTo && messages.sent.copy(receipt.copyTo)}
    </p>
  )
}
