import type { ManagedSubmission, Mark } from '@kforms/api'
import {
  type Answers,
  correctorOf,
  formatNumber,
  type Question,
  type QuestionScore,
  questionsOf,
  scoreOf,
} from '@kforms/core'
import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLocation } from 'react-router'
import { filesReceived } from '../api.ts'
import { described, useNumber } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'
import { type Marking, useMarking } from './marking.ts'
import { mayRelease, type Release, ReleaseDialog } from './release-scores.tsx'

const text = messages.correcting
const fieldOf = (id: string) => `give-${id}`
/** With what somebody goes on correcting, one submission after another. */
const isGoingOn = { isCorrecting: true }

interface Props {
  submission: ManagedSubmission
  /** Where another submission is. */
  addressOf: (number: string) => string
}

/** What somebody has answered to a questionnaire, to correct it: the points of each answer, and what is said of it. */
export function Correcting({ submission, addressOf }: Props) {
  const managed = useManagedForm()
  const { slug } = managed
  const { number, form, nextPending, release, canChangeRelease, reader } = submission
  const answers = submission.answers as Answers
  const marking = useMarking(submission)
  const { marks, comment, status, say, keep } = marking
  const [releasing, setReleasing] = useState<Release>()
  const [released, setReleased] = useState<string>()
  const given = Object.fromEntries(
    Object.entries(marks).flatMap(([id, { points }]) => (points === undefined ? [] : [[id, points]])),
  )
  const score = scoreOf(form, answers, given)
  const own = new Map(scoreOf(form, answers).questions.map((each) => [each.id, each.points]))
  const pending = score.questions.filter(({ verdict }) => verdict === 'pending').map(({ id }) => id)
  const place = useRef<HTMLDivElement>(null)
  const { state } = useLocation()

  // Whoever is correcting one after another can write the points at once.
  const isNext = useRef((state as typeof isGoingOn | null)?.isCorrecting)
  useEffect(() => {
    if (isNext.current && pending[0]) goTo(pending[0])
    isNext.current = false
  })

  const givingOf = (question: Question, mark: QuestionScore) => {
    const shared = { question, mark, own: own.get(question.id), marking }
    return {
      isRight: shared.own === mark.of,
      points: <Points {...shared} />,
      by: <GivenBy {...shared} said={marks[question.id]} />,
      notes: <Notes question={question} mark={mark} said={marks[question.id]?.comment} marking={marking} />,
    }
  }
  const mayPublish = mayRelease(managed) && release === 'unreleased' && pending.length === 0
  const isByPerson = questionsOf(form.pages).some(
    (question) => own.has(question.id) && correctorOf(question) !== 'itself',
  )
  return (
    <div ref={place} onKeyDown={(event) => moveOn(event, place)} role="presentation">
      {release === 'released' && (
        <div className="notice notice--changed">
          <p>{text.isReleased}</p>
          {canChangeRelease && mayRelease(managed) && (
            <button
              type="button"
              className="link-button"
              aria-haspopup="dialog"
              onClick={() => setReleasing({ isReleased: false, numbers: [number] })}
            >
              {messages.release.hide.action(1)}
            </button>
          )}
        </div>
      )}
      <AnswerPages
        form={form}
        answers={answers}
        score={score}
        givingOf={givingOf}
        filesAt={filesReceived(slug, number)}
      />
      <section className={comment ? 'block grade' : 'block grade grade--none'} aria-labelledby="overall">
        <h3 className="block__title" id="overall">
          {text.overall}
        </h3>
        <div className="grade__body">
          <textarea
            className="input give__comment"
            rows={2}
            maxLength={longest}
            aria-labelledby="overall"
            aria-describedby="overall-help"
            value={comment}
            onChange={({ target }) => say(undefined, target.value)}
            onBlur={keep}
          />
          <p className="prop__help" id="overall-help">
            {text.overallHelp[release ?? 'never']}
          </p>
        </div>
      </section>
      <div className="picked picked--score" role="group" aria-label={text.score}>
        <p role="status">
          <strong>
            {text.of(formatNumber(score.points), formatNumber(score.of + (score.pending?.points ?? 0)))}
          </strong>
          {pending.length > 0 && ` ${text.soFar}`}
        </p>
        {pending[0] && (
          <button type="button" className="link-button picked__todo" onClick={() => goTo(pending[0]!)}>
            <Icon name="pending" />
            {text.missing(pending.length)}
          </button>
        )}
        <Status marking={marking} />
        {released && <JustDone key={released} text={released} />}
        {(nextPending || isByPerson || mayPublish) && (
          <div className="picked__do">
            {mayPublish && (
              <button
                type="button"
                className={nextPending ? 'button' : 'button button--primary'}
                aria-haspopup="dialog"
                // What has just been written has to be kept before.
                disabled={status === 'saving' || status === 'failed'}
                onClick={() =>
                  setReleasing({
                    isReleased: true,
                    numbers: [number],
                    byLink: reader === 'link' ? 1 : 0,
                    notRead: reader === 'nobody' ? 1 : 0,
                  })
                }
              >
                {messages.release.publish.action(1)}
              </button>
            )}
            {nextPending ? (
              <Link
                className="button button--primary picked__next"
                to={addressOf(nextPending)}
                state={isGoingOn}
              >
                {text.next}
                <Icon name="right" />
              </Link>
            ) : (
              isByPerson && <p className="picked__hint">{pending.length > 0 ? text.isLast : text.noneLeft}</p>
            )}
          </div>
        )}
      </div>
      {releasing && (
        <ReleaseDialog {...releasing} onDone={setReleased} onClose={() => setReleasing(undefined)} />
      )}
    </div>
  )
}

const longest = 2000

/** It takes the focus: what was pressed is no longer there. */
function JustDone({ text: said }: { text: string }) {
  const line = useRef<HTMLParagraphElement>(null)
  useEffect(() => line.current?.focus(), [])
  return (
    <p className="picked__hint" ref={line} tabIndex={-1}>
      {said}
    </p>
  )
}

/** The points of a question are ready to be written over. */
function goTo(question: string) {
  const field = document.getElementById(fieldOf(question)) as HTMLInputElement | null
  field?.focus()
  field?.select()
}

/** With Enter, to the points of the next answer, and after the last one, to the next submission. With Shift, back. */
function moveOn(event: KeyboardEvent, place: RefObject<HTMLElement | null>) {
  const { key, shiftKey, target } = event
  if (key !== 'Enter' || !(target instanceof HTMLInputElement) || !target.id.startsWith(fieldOf(''))) return
  event.preventDefault()
  const all = [...place.current!.querySelectorAll<HTMLElement>('.give__own .input, .picked__next')]
  const next = all[all.indexOf(target) + (shiftKey ? -1 : 1)]
  next?.focus()
  if (next instanceof HTMLInputElement) next.select()
}

interface GivingProps {
  question: Question
  mark: QuestionScore
  /** The points that it has by itself. Nothing if a person has to say them. */
  own: number | undefined
  marking: Marking
}

/** None, half and all of them with a click; any other, written. */
function Points({ question: { id, label }, mark, own, marking: { give, keep } }: GivingProps) {
  const { points, of } = mark
  // While it is blank, to write another one, it does not go back to the ones that it has by itself.
  const [isBlank, setIsBlank] = useState(false)
  const { input, problem } = useNumber({
    value: isBlank ? undefined : points,
    min: 0,
    max: of,
    hasDecimals: true,
    mostDecimals: 2,
    onChange: (next) => {
      setIsBlank(next === undefined)
      give(id, next === undefined || next === own ? null : next, true)
    },
  })
  const field = fieldOf(id)
  const quick = [...new Set([0, Number((of / 2).toFixed(2)), of])]
  return (
    <div className={own === undefined ? 'give give--quick' : 'give'}>
      {own === undefined && (
        <div className="quick" role="radiogroup" aria-label={text.choosePoints(label)}>
          {quick.map((value) => (
            <label key={value} className="quick__one">
              <input
                type="radio"
                name={`quick-${id}`}
                checked={points === value}
                onChange={() => give(id, value)}
              />
              <span>{formatNumber(value)}</span>
            </label>
          ))}
        </div>
      )}
      <span className="give__own">
        <input
          {...described({ id: field, problem })}
          {...input}
          aria-label={text.pointsOf(label, formatNumber(of))}
          onBlur={() => {
            setIsBlank(false)
            keep()
          }}
        />
        <span aria-hidden="true">{text.most(formatNumber(of))}</span>
      </span>
      {problem && (
        <p className="question__error give__problem" id={`${field}-problem`}>
          <Icon name="alert" />
          <span>
            <span className="visually-hidden">{messages.fill.error}</span> {problem}
          </span>
        </p>
      )}
    </div>
  )
}

/** Who has given its points, if they are not the ones that it had by itself, or if it was another person. */
function GivenBy({
  question: { id },
  own,
  said,
  marking: { give },
}: Omit<GivingProps, 'mark'> & { said: Mark | undefined }) {
  if (said?.points === undefined) return null
  const { givenBy } = said
  const who = givenBy && (givenBy.isYou ? 'you' : givenBy.name)
  if (own === undefined)
    return (
      who &&
      who !== 'you' && (
        <p className="result__by">
          <Icon name="person" />
          <span>{text.correctedBy(who)}</span>
        </p>
      )
    )
  const before = formatNumber(own)
  const goBack = () => {
    // The button goes away.
    document.getElementById(fieldOf(id))?.focus()
    give(id, null)
  }
  return (
    <p className="result__by">
      <Icon name="person" />
      <span>
        {who === 'you' ? text.changedByYou(before) : text.changedBy(who, before)}{' '}
        <button type="button" className="link-button" onClick={goBack}>
          {text.goBackTo(before)}
        </button>
      </span>
    </p>
  )
}

interface NotesProps extends Omit<GivingProps, 'own'> {
  said: string | undefined
}

/** What to look at to correct it, and what is said of the answer. */
function Notes({ question, mark, said, marking: { say, keep } }: NotesProps) {
  const { id, label } = question
  // It stays although it is blank: under it are the points that somebody is going to press.
  const [isOpen, setIsOpen] = useState(Boolean(said))
  const key = 'answerKey' in question ? question.answerKey : undefined
  const guide = key && 'guide' in key ? key.guide : undefined
  const field = `say-${id}`
  const open = () => {
    flushSync(() => setIsOpen(true))
    document.getElementById(field)?.focus()
  }
  return (
    <>
      {guide && mark.verdict !== 'blank' && (
        <p className="result__says">
          <b>{text.guide}</b> {guide}
        </p>
      )}
      {isOpen ? (
        <textarea
          id={field}
          className="input give__comment"
          rows={1}
          maxLength={longest}
          aria-label={text.commentOn(label)}
          value={said ?? ''}
          onChange={({ target }) => say(id, target.value)}
          onBlur={keep}
        />
      ) : (
        <button type="button" className="link-button give__add" onClick={open}>
          {text.addComment}
          <span className="visually-hidden"> {text.toAnswer(label)}</span>
        </button>
      )}
    </>
  )
}

function Status({ marking: { status, keep } }: { marking: Marking }) {
  return (
    <>
      <p className={`save-state save-state--${status ?? 'saved'}`} role="status">
        {(status === 'saving' || status === 'saved') && (
          <>
            <Icon name="saved" />
            {messages.edit[status]}
          </>
        )}
      </p>
      <div role="alert">
        {status === 'failed' && (
          <p className="picked__failed">
            {text.failed}{' '}
            <button type="button" className="link-button" onClick={keep}>
              {text.tryAgain}
            </button>
          </p>
        )}
      </div>
    </>
  )
}
