import type { AnsweredForm, ChangeReceipt, Reply } from '@kaduforms/api'
import type { Answers } from '@kaduforms/core'
import { type ReactNode, useEffect, useRef } from 'react'
import { Link, useLoaderData, useLocation } from 'react-router'
import { filesOfSubmission } from '../api.ts'
import { InLanguage, useLang, useReadingIn, useTranslated, useWords } from '../words/reading-in.tsx'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Remark, ScoreText } from '../pages/marked-answer.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { deadline, longDate } from '../when.ts'
import { OwnState } from './own-state.tsx'

/** One of them, as it was answered. */
export function OwnSubmissionPage() {
  const found = useLoaderData<AnsweredForm>()
  return (
    <InLanguage form={found.form} only={found.language ?? found.form.language}>
      <OwnSubmission {...found} />
    </InLanguage>
  )
}

function OwnSubmission(found: AnsweredForm) {
  const { number, changes, closesAt, scoreState, correction } = found
  const words = useWords()
  const { own: text } = words
  return (
    <AnsweredWithScore
      {...found}
      filesAt={filesOfSubmission(number)}
      head={
        <>
          <Link className="back" to="/sent">
            <Icon name="back" />
            {text.title}
          </Link>
          <JustChanged />
          <AnsweredHead
            {...found}
            action={
              changes === 'open' && (
                <Link className="button" to="change">
                  {text.change}
                </Link>
              )
            }
          >
            {changes !== 'never' && !correction && (
              <p className="submission-head__until">
                {changes === 'over'
                  ? text.over
                  : closesAt && text.changeUntil(deadline(new Date(closesAt), words))}
              </p>
            )}
          </AnsweredHead>
        </>
      }
      note={
        scoreState === 'waiting' ? (
          <p className="notice notice--changed">{words.marks.waiting}</p>
        ) : (
          <OwnState {...found} />
        )
      }
    />
  )
}

interface HeadProps extends Reply {
  /** What else can be done with it. */
  action?: ReactNode
  children?: ReactNode
}

/** Which one it is, and when it was sent. */
export function AnsweredHead({ form: whole, number, submittedAt, changedAt, action, children }: HeadProps) {
  const words = useWords()
  const langOf = useLang()
  const { title } = useTranslated(whole)
  return (
    <div className="submission-head submission-head--own">
      <h1 lang={langOf(title)}>{title}</h1>
      <div className="submission-head__actions">
        {action}
        <button type="button" className="button" onClick={() => print()}>
          <Icon name="print" />
          {words.sent.print}
        </button>
      </div>
      <p>
        <strong className="submission-head__number">{number}</strong>
        <time dateTime={submittedAt}>{longDate(new Date(submittedAt), words)}</time>
        {changedAt && (
          <time dateTime={changedAt}>{words.own.changedAt(longDate(new Date(changedAt), words))}</time>
        )}
      </p>
      {children}
    </div>
  )
}

interface AnsweredProps extends Reply {
  head: ReactNode
  /** What is said before its score. */
  note: ReactNode
  /** Where its files are. Without it, only their names are seen. */
  filesAt?: string
}

/** What somebody answered and, if it is a questionnaire, what can be known of its score. */
export function AnsweredWithScore({
  number,
  submittedAt,
  form: whole,
  answers,
  score,
  comment,
  comments,
  head,
  note,
  filesAt,
}: AnsweredProps) {
  const institution = useInstitution()
  const { marks: text } = useWords()
  const form = useTranslated(whole)
  return (
    <main className="page page--form" lang={useReadingIn().ofPage}>
      <title>{`${form.title} · ${number} · ${institution}`}</title>
      {head}
      {note}
      {score && (
        <section className="block block--fit grade" aria-labelledby="grade">
          <h2 className="block__title" id="grade">
            {text.title}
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
        submittedAt={submittedAt}
        score={score}
        comments={comments}
        filesAt={filesAt}
        level={2}
      />
    </main>
  )
}

/** For who comes from changing it, or from correcting it. */
export function JustChanged() {
  const { own: text, sent } = useWords()
  const receipt = (useLocation().state as { change?: ChangeReceipt } | null)?.change
  const notice = useRef<HTMLParagraphElement>(null)
  useEffect(() => notice.current?.focus({ preventScroll: true }), [])
  if (!receipt) return null
  return (
    <p ref={notice} tabIndex={-1} className="notice">
      {receipt.isCorrected ? text.request.justCorrected : text.justChanged}{' '}
      {receipt.copyTo && sent.copy(receipt.copyTo)}
    </p>
  )
}
