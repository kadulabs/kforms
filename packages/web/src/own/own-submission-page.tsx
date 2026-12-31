import type { AnsweredForm, ChangeReceipt } from '@kforms/api'
import type { Answers } from '@kforms/core'
import { useEffect, useRef } from 'react'
import { Link, useLoaderData, useLocation } from 'react-router'
import { filesOfSubmission } from '../api.ts'
import { InLanguage, useLang, useReadingIn, useTranslated, useWords } from '../words/reading-in.tsx'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Remark, ScoreText } from '../pages/marked-answer.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { deadline, longDate } from '../when.ts'

/** One of them, as it was answered. */
export function OwnSubmissionPage() {
  const found = useLoaderData<AnsweredForm>()
  return (
    <InLanguage form={found.form} only={found.language ?? found.form.language}>
      <OwnSubmission {...found} />
    </InLanguage>
  )
}

function OwnSubmission({
  number,
  submittedAt,
  changedAt,
  changes,
  closesAt,
  form: whole,
  answers,
  score,
  scoreState,
  comment,
  comments,
}: AnsweredForm) {
  const institution = useInstitution()
  const words = useWords()
  const { own: text } = words
  const langOf = useLang()
  const form = useTranslated(whole)
  return (
    <main className="page page--form" lang={useReadingIn().ofPage}>
      <title>{`${form.title} · ${number} · ${institution}`}</title>
      <Link className="back" to="/sent">
        <Icon name="back" />
        {text.title}
      </Link>
      <JustChanged />
      <div className="submission-head submission-head--own">
        <h1 lang={langOf(form.title)}>{form.title}</h1>
        <div className="submission-head__actions">
          {changes === 'open' && (
            <Link className="button" to="change">
              {text.change}
            </Link>
          )}
          <button type="button" className="button" onClick={() => print()}>
            <Icon name="print" />
            {words.sent.print}
          </button>
        </div>
        <p>
          <strong className="submission-head__number">{number}</strong>
          <time dateTime={submittedAt}>{longDate(new Date(submittedAt), words)}</time>
          {changedAt && (
            <time dateTime={changedAt}>{text.changedAt(longDate(new Date(changedAt), words))}</time>
          )}
        </p>
        {changes !== 'never' && (
          <p className="submission-head__until">
            {changes === 'over'
              ? text.over
              : closesAt && text.changeUntil(deadline(new Date(closesAt), words))}
          </p>
        )}
      </div>
      {scoreState === 'waiting' && <p className="notice notice--changed">{words.marks.waiting}</p>}
      {score && (
        <section className="block block--fit grade" aria-labelledby="grade">
          <h2 className="block__title" id="grade">
            {words.marks.title}
          </h2>
          <div className="grade__body">
            <ScoreText score={score} />
            {comment && <Remark text={comment} />}
          </div>
        </section>
      )}
      <AnswerPages
        form={form}
        answers={answers as Answers}
        score={score}
        comments={comments}
        filesAt={filesOfSubmission(number)}
        level={2}
      />
    </main>
  )
}

/** For who comes from changing it. */
function JustChanged() {
  const { own: text, sent } = useWords()
  const receipt = (useLocation().state as { change?: ChangeReceipt } | null)?.change
  const notice = useRef<HTMLParagraphElement>(null)
  useEffect(() => notice.current?.focus({ preventScroll: true }), [])
  if (!receipt) return null
  return (
    <p ref={notice} tabIndex={-1} className="notice">
      {text.justChanged} {receipt.copyTo && sent.copy(receipt.copyTo)}
    </p>
  )
}
