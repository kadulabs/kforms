import type { Amendment, ManagedSubmission, StateChange } from '@kaduforms/api'
import {
  type Answers,
  type Changed,
  changedBetween,
  checkAmended,
  dayIn,
  emailIn,
  type Form,
  isCalculated,
  isOnlyOfSender,
  isSame,
  onDay,
  type Question,
  questionsOf,
  seenWith,
  withoutPlaces,
} from '@kaduforms/core'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate, useRevalidator } from 'react-router'
import { amendSubmission } from '../api.ts'
import { CheckProperty, TextProperty } from '../edit/fields.tsx'
import { useAfterPress } from '../fill/after-press.ts'
import { QuestionField } from '../fill/question.tsx'
import { fromValues, offeredIn, toValues, type Written, writtenFrom } from '../fill/written.ts'
import { messages } from '../messages.ts'
import { AnswerValue } from '../pages/answer-list.tsx'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { useWords } from '../words/reading-in.tsx'
import { ChangedList } from './asking.tsx'
import { BlocksToFill } from './blocks-to-fill.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { longest } from './giving.tsx'
import { useLeaving } from './leaving.ts'
import { sayNext } from './notice-line.tsx'
import { focusOnWrong } from './unit.tsx'

// Who reviews a request corrects something of what was sent, such as a number with a mistake.

const text = messages.reviewing.amending

/** With what it begins: nothing, or what there was before something was corrected. */
export interface Start {
  written: Written
  reason: string
}
export const fromNothing: Start = { written: {}, reason: '' }

/** To put what there was before something was corrected. Nothing if it already is as it was. */
export function toPutBack(questions: Question[], answers: Answers, changed: Changed): Start | undefined {
  const back = questions.filter(
    (question) =>
      question.id in changed &&
      !isCalculated(question) &&
      !isOnlyOfSender(question) &&
      !isSame(changed[question.id]!.before, answers[question.id]),
  )
  if (back.length === 0) return undefined
  const written = fromValues(Object.fromEntries(back.map(({ id }) => [id, changed[id]!.before])))
  return { written, reason: text.putBackReason }
}

/** What there was the last time that something was corrected, also by who sent it, by question. */
export function beforeIt(changes: StateChange[], amendments: Amendment[]): Changed {
  const last = changes.findLast(({ corrected }) => corrected)
  const later = amendments.filter(({ at }) => !last || Date.parse(at) > Date.parse(last.at))
  return Object.assign({}, last?.corrected, ...later.map(({ changed }) => changed)) as Changed
}

interface Props {
  submission: ManagedSubmission
  request: NonNullable<ManagedSubmission['request']>
  start: Start
  filesAt: string
  /** Where the others are. */
  table: string
  onDone: () => void
  onCancel: () => void
}

/** What was sent, to write in it. Nothing is kept until it is said why. */
export function Amend({ submission, request, start, filesAt, table, onDone, onCancel }: Props) {
  const { slug } = useManagedForm()
  const { fill: words } = useWords()
  const { timeZone } = useInstallation()
  const { number, submittedAt, changedAt, person } = submission
  const sent = submission.answers as Answers
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const afterPress = useAfterPress()
  /** Only what this person has written: the rest can change meanwhile. */
  const [mine, setMine] = useState(start.written)
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const [isTried, setIsTried] = useState(false)
  const [isAsking, setIsAsking] = useState(false)
  const [news, setNews] = useState<string>()

  // Who reviews it can go over the places that there are.
  const form = withoutPlaces(onDay(submission.form as Form, dayIn(timeZone, new Date(submittedAt))))
  const written = { ...writtenFrom(questionsOf(seenWith(form, sent).pages), sent), ...mine }
  const values = toValues(form, written)
  const { pages } = seenWith(form, values)
  const { answers, problems } = checkAmended(form, sent, values)
  const changed = changedBetween(sent, answers)
  const total = questionsOf(form.pages).filter(
    (question) => question.id in changed && !isCalculated(question),
  ).length
  const blocker = useLeaving(total > 0)

  const problemOf = (question: Question) => {
    const problem = problems.find((each) => each.question === question.id)
    if (isTried || isCalculated(question)) return problem
    return left.has(question.id) && problem?.code !== 'missing' ? problem : undefined
  }
  const goOn = () => {
    setNews(undefined)
    if (problems.length === 0) return setIsAsking(true)
    flushSync(() => setIsTried(true))
    focusOnWrong('.amend')
  }
  const keep = async (said: { reason: string; isEmailed: boolean }) => {
    const done = await amendSubmission(slug, number, {
      answers: values,
      ...(changedAt && { changedAt }),
      ...said,
    })
    if (done && !done.isSeen) {
      // Nothing is left here to ask for before going.
      flushSync(() => setMine({}))
      sayNext({ text: text.notSeen(number) })
      return navigate(table, { replace: true })
    }
    await revalidate()
    if (done) onDone()
    else setNews(messages.reviewing.hasChanged)
  }
  return (
    <>
      <div className="amend">
        {pages.map((page) => (
          <section key={page.id} className="amend__page" aria-labelledby={`page-${page.id}`}>
            <h3 id={`page-${page.id}`}>{page.title.trim() || words.questions}</h3>
            <BlocksToFill page={page}>
              {(question) =>
                isOnlyOfSender(question) ? (
                  <Fixed key={question.id} question={question} answer={sent[question.id]} filesAt={filesAt} />
                ) : (
                  <QuestionField
                    key={question.id}
                    question={question}
                    value={offeredIn(question, written[question.id])}
                    problem={problemOf(question)}
                    onChange={(value) => {
                      setMine((before) => ({ ...before, [question.id]: value }))
                      setNews(undefined)
                    }}
                    onLeave={() => afterPress(() => setLeft((before) => new Set(before).add(question.id)))}
                  />
                )
              }
            </BlocksToFill>
          </section>
        ))}
      </div>
      <div className="picked picked--state" role="group" aria-label={text.title}>
        <p role="status">
          <strong>{text.count(total)}</strong>
        </p>
        {news && total === 0 ? (
          <p className="picked__failed" role="alert">
            {news}
          </p>
        ) : (
          <p className="picked__hint">{text.hint}</p>
        )}
        <div className="picked__do">
          <button type="button" className="button" onClick={onCancel}>
            {text.cancel}
          </button>
          <button
            type="button"
            className="button button--primary"
            aria-haspopup="dialog"
            aria-disabled={total === 0 || undefined}
            onClick={() => total > 0 && goOn()}
          >
            {text.goOn}
          </button>
        </div>
      </div>
      {isAsking && total > 0 && (
        <AmendDialog
          title={text.ask(number, person?.name)}
          changed={changed}
          questions={questionsOf(form.pages)}
          filesAt={filesAt}
          reason={start.reason}
          isRead={request.reader !== 'nobody'}
          // What is being corrected can be where it is told.
          email={person ? request.email : request.email && emailIn(form, answers)}
          news={news}
          onKeep={keep}
          onClose={() => setIsAsking(false)}
        />
      )}
      {blocker.state === 'blocked' && (
        <Confirm
          title={text.leaving.title}
          detail={text.leaving.detail}
          action={text.leaving.action}
          startsAtCancel
          onConfirm={async () => blocker.proceed()}
          onClose={() => blocker.reset()}
        />
      )}
    </>
  )
}

interface FixedProps {
  question: Question
  answer: Answers[string] | undefined
  filesAt: string
}

/** What can only be changed by who has sent it. */
const Fixed = ({ question, answer, filesAt }: FixedProps) => (
  <div className="question amend__fixed">
    <p className="question__label">{question.label}</p>
    <AnswerValue question={question} answer={answer} filesAt={filesAt} />
    <p className="amend__why">{text.fixed}</p>
  </div>
)

interface DialogProps {
  title: string
  changed: Changed
  questions: Question[]
  filesAt: string
  reason: string
  isRead: boolean
  /** Where who has sent it can be told that there is something new. */
  email: string | undefined
  /** Somebody else has done something with it meanwhile. */
  news: string | undefined
  onKeep: (said: { reason: string; isEmailed: boolean }) => Promise<void>
  onClose: () => void
}

/** The last thing: what is going to change, and why. */
function AmendDialog({
  title,
  changed,
  questions,
  filesAt,
  reason: proposed,
  isRead,
  email,
  news,
  onKeep,
  onClose,
}: DialogProps) {
  const [reason, setReason] = useState(proposed)
  const [isEmailed, setIsEmailed] = useState(true)
  const [isMissing, setIsMissing] = useState(false)
  const { why, whyHelp, whyHelpAlone, missing, email: byEmail, emailHelp } = messages.reviewing
  const confirm = async () => {
    if (reason.trim()) return onKeep({ reason, isEmailed: isEmailed && email !== undefined })
    flushSync(() => setIsMissing(true))
    document.getElementById('reason')!.focus()
  }
  return (
    <Confirm isForm title={title} action={text.action} news={news} onConfirm={confirm} onClose={onClose}>
      <ChangedList corrected={changed} questions={questions} filesAt={filesAt} />
      <TextProperty
        id="reason"
        label={why}
        help={isRead ? whyHelp : whyHelpAlone}
        isRequired
        problem={isMissing ? missing : undefined}
        rows={2}
        isLong
        maxLength={longest}
        value={reason}
        onChange={(next) => {
          setReason(next)
          setIsMissing(false)
        }}
      />
      {email && (
        <CheckProperty
          label={byEmail}
          help={emailHelp(email)}
          isChecked={isEmailed}
          onChange={setIsEmailed}
        />
      )}
    </Confirm>
  )
}

/** Over the answers: to begin, and what has just been done. */
export const AmendStart = ({
  isDone,
  onStart,
}: {
  isDone: boolean
  /** Nothing if nobody can correct it now. */
  onStart: (() => void) | undefined
}) => (
  <div className="amend__start">
    <p id="amended" role="status" tabIndex={-1}>
      {isDone && (
        <>
          <Icon name="check" />
          {text.done}
        </>
      )}
    </p>
    {onStart && (
      <button type="button" id="amend" className="link-button" onClick={onStart}>
        <Icon name="pencil" />
        {text.start}
      </button>
    )}
  </div>
)
