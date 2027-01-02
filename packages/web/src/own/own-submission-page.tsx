import type { AnsweredForm, Reply } from '@kaduforms/api'
import type { Answers } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { Link, useLoaderData } from 'react-router'
import { filesOfSubmission, submissionAt } from '../api.ts'
import { InLanguage, useLang, useReadingIn, useTranslated, useWords } from '../words/reading-in.tsx'
import { WriteTo } from '../fill/refused-page.tsx'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Remark, ScoreText } from '../pages/marked-answer.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { deadline, longDate } from '../when.ts'
import { LetterList } from '../letter/letter-list.tsx'
import { NextForms } from '../fill/next-forms.tsx'
import { JustChanged } from './just-changed.tsx'
import { LinkedTo } from '../pages/linked-to.tsx'
import { OwnMessages } from './own-messages.tsx'
import { OwnState } from './own-state.tsx'
import { SendAgain } from './send-again.tsx'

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
  const { number, changes, closesAt, scoreState, correction, again, answers } = found
  const words = useWords()
  const { own: text } = words
  return (
    <AnsweredWithScore
      {...found}
      filesAt={filesOfSubmission(number)}
      address={`/sent/${number}`}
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
              <>
                {changes === 'open' && (
                  <Link className="button" to="change">
                    {text.change}
                  </Link>
                )}
                {again && <SendAgain again={again} answers={answers as Answers} />}
              </>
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
          <LinkedTo {...found} text={text} addressOf={(linked) => `/sent/${linked.number}`} />
        </>
      }
      note={
        scoreState === 'waiting' ? (
          <p className="notice notice--changed">{words.marks.waiting}</p>
        ) : (
          <>
            <OwnState {...found} address={submissionAt(number)} />
            <OwnMessages {...found} address={submissionAt(number)} />
          </>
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
export function AnsweredHead({
  form: whole,
  number,
  submittedAt,
  isReceived,
  changedAt,
  action,
  children,
}: HeadProps) {
  const words = useWords()
  const langOf = useLang()
  const { title, contact = '' } = useTranslated(whole)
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
        {isReceived && (
          <span>
            {words.own.forYou}{' '}
            {contact.trim() && <WriteTo email={contact.trim()} words={words.own.ifWrong} />}
          </span>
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
  /** Of its page: what has been written with it is under it. */
  address: string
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
  told,
  letters,
  next,
  address,
  head,
  note,
  filesAt,
}: AnsweredProps) {
  const institution = useInstitution()
  const { marks: text, own } = useWords()
  const form = useTranslated(whole)
  return (
    <main className="page page--form" lang={useReadingIn().ofPage}>
      <title>{`${form.title} · ${number} · ${institution}`}</title>
      {head}
      {note}
      {next && <NextForms next={next} before={{ title: form.title, number }} />}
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
      {letters && (
        <section className="block block--fit letters" aria-labelledby="letters">
          <h2 className="block__title" id="letters">
            {own.letters.title}
          </h2>
          <LetterList letters={letters} address={address} />
        </section>
      )}
      {told && (
        <section className="block" aria-labelledby="told">
          <h2 className="block__title" id="told">
            {own.told}
          </h2>
          <dl>
            {told.map(({ label, lines }) => (
              <div key={[label, ...lines].join(' ')} className="answer">
                <dt>{label}</dt>
                {lines.map((line) => (
                  <dd key={line}>{line}</dd>
                ))}
              </div>
            ))}
          </dl>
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
