import type { Receipt } from '@kaduforms/api'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLoaderData, useLocation } from 'react-router'
import { InLanguage, useTranslated, useWords } from '../words/reading-in.tsx'
import { AnswerPages } from '../pages/answer-list.tsx'
import { AddressField } from '../pages/copy.tsx'
import { ScoreText } from '../pages/marked-answer.tsx'
import { longDate } from '../when.ts'
import type { Trial } from './filling.ts'
import { formOf, type Opened } from './form-page.tsx'
import { Contact } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'
import type { AboutForm } from './form-intro.tsx'
import { LetterList } from '../letter/letter-list.tsx'
import { useIsInside } from './inside.tsx'
import { findJustSent, forgetJustSent, type JustSent } from './just-sent.ts'
import { NextForms } from './next-forms.tsx'
import { OwnerMessage } from './owner-message.tsx'

/** The number of what was sent. The form may have been closed since then. */
export function SentPage() {
  const opened = useLoaderData<Opened>()
  const form = formOf(opened)
  return (
    <InLanguage form={form}>
      <Sent form={form} address={opened.address} isTrial={false} />
    </InLanguage>
  )
}

export function TrialSentPage() {
  const { form, address } = useLoaderData<Trial>()
  return (
    <InLanguage form={form} isTrial>
      <Sent form={form} address={address} isTrial />
    </InLanguage>
  )
}

interface Props {
  form: AboutForm
  address: string
  isTrial: boolean
}

function Sent({ form: whole, address, isTrial }: Props) {
  const words = useWords()
  const { sent: text } = words
  const form = useTranslated(whole)
  // It is only in the history of this browser: a link that is shared does not have it.
  const receipt = (useLocation().state as { receipt?: Receipt } | null)?.receipt
  const sent = useJustSent(receipt?.number)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  if (!receipt) return <Navigate to={address} replace />

  const {
    number,
    submittedAt,
    message,
    messageIn,
    offersAnother,
    isNamed,
    canChange,
    isRequest,
    letters,
    copyTo,
    isTimeOver,
    isScoreLater,
    scoreTo,
  } = receipt
  const lettersAt = isNamed ? `/sent/${number}` : sent?.code && `/reply/${sent.code}`
  const title = isTimeOver ? text.timeOver.title : text.title
  return (
    <FormFrame form={form} part={title} isTrial={isTrial} moment="end">
      <div className="block block--fit receipt">
        <h2 ref={heading} tabIndex={-1}>
          <svg className="receipt__mark" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8" />
            <path d={isTimeOver ? 'M10 5.5V10l3 2' : 'm6.5 10.2 2.4 2.4 4.6-5'} />
          </svg>
          {title}
        </h2>
        {isTimeOver && <p className="receipt__message">{text.timeOver.detail}</p>}
        {sent?.score && <ScoreText score={sent.score} />}
        {scoreTo ? (
          <p className="receipt__message">{words.marks.sendTo(scoreTo)}</p>
        ) : (
          isScoreLater && <p className="receipt__message">{words.marks.later}</p>
        )}
        {message && <OwnerMessage className="receipt__message" message={message} messageIn={messageIn} />}
        <dl className="receipt__facts">
          <div>
            <dt>{text.number}</dt>
            <dd className="receipt__number">{number}</dd>
          </div>
          <div>
            <dt>{text.when}</dt>
            <dd>
              <time dateTime={submittedAt}>{longDate(new Date(submittedAt), words)}</time>
            </dd>
          </div>
          {form.contact?.trim() && (
            <div>
              <dt>{words.fill.contact}</dt>
              <dd>
                <Contact contact={form.contact} />
              </dd>
            </div>
          )}
        </dl>
        {lettersAt && letters && (
          <section className="receipt__letters" aria-labelledby="letters">
            <h3 id="letters">{words.own.letters.title}</h3>
            <LetterList letters={letters} address={lettersAt} />
          </section>
        )}
        {sent?.code && (
          <AddressField
            label={isRequest ? text.link.label : words.own.letters.keep}
            help={text.link.help}
            copy={text.link.copy}
            done={text.link.copied}
            value={linkTo(sent.code)}
          />
        )}
        {/* In its field only the beginning would be read. */}
        {sent?.code && <p className="only-printed receipt__link">{linkTo(sent.code)}</p>}
        <p className="receipt__note">
          {isNamed ? (
            <>
              {text.own.start}{' '}
              {isTrial ? words.own.title : <Link to={`/sent/${number}`}>{words.own.title}</Link>},{' '}
              {isRequest
                ? text.own[canChange ? 'requestChange' : 'request']
                : canChange
                  ? text.own.change
                  : isScoreLater
                    ? words.marks.readThere
                    : text.own.read}
            </>
          ) : sent?.score && !scoreTo ? (
            words.marks.keep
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
      {sent?.next && <NextForms next={sent.next} before={{ title: form.title, number }} />}
      {sent && (
        <div className={sent.score?.questions ? undefined : 'only-printed'}>
          {sent.score?.questions && <h2 className="results-title">{words.marks.answers}</h2>}
          <SentAnswers {...sent} submittedAt={submittedAt} />
        </div>
      )}
    </FormFrame>
  )
}

const linkTo = (code: string) => `${location.origin}/reply/${code}`

const SentAnswers = ({ form, answers, score, submittedAt }: JustSent & { submittedAt: string }) => (
  <AnswerPages form={useTranslated(form)} answers={answers} score={score} submittedAt={submittedAt} />
)

function Next({ address, isTrial, offersAnother }: Omit<Props, 'form'> & { offersAnother: boolean }) {
  const { sent: text } = useWords()
  if (useIsInside() && !offersAnother) return null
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
