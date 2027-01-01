import type { ManagedSubmission, MarkChange } from '@kaduforms/api'
import {
  type Answers,
  correctorOf,
  formatNumber,
  type Question,
  type QuestionScore,
  questionsOf,
  scoreOf,
} from '@kaduforms/core'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { commentSubmission, filesReceived, markAnswer } from '../api.ts'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'
import { Comment, GivenBy, goTo, Guide, longest, MarkingState, moveOn, Points } from './giving.tsx'
import { ofAll, useMarking } from './marking.ts'
import { mayRelease, type Release, ReleaseDialog } from './release-scores.tsx'

const text = messages.correcting
/** With what somebody goes on correcting, one submission after another. */
const isGoingOn = { isCorrecting: true }

interface Props {
  submission: ManagedSubmission
  /** Where another submission is. */
  addressOf: (number: string) => string
  /** After what is said of all of it. */
  children: ReactNode
}

/** What somebody has answered to a questionnaire, to correct it: the points of each answer, and what is said of it. */
export function Correcting({ submission, addressOf, children }: Props) {
  const managed = useManagedForm()
  const { slug } = managed
  const { number, form, nextPending, release, canChangeRelease, reader } = submission
  const answers = submission.answers as Answers
  const send = useCallback(
    (question: string, change: MarkChange) =>
      question === ofAll
        ? commentSubmission(slug, number, change.comment!)
        : markAnswer(slug, number, question, change),
    [number, slug],
  )
  const marking = useMarking({ marks: submission.marks ?? {}, comment: submission.comment, send })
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
    const { id, label } = question
    const shared = { id, own: own.get(id), marking }
    return {
      isRight: shared.own === mark.of,
      points: <Points {...shared} label={label} mark={mark} />,
      by: <GivenBy {...shared} said={marks[id]} />,
      notes: (
        <>
          {mark.verdict !== 'blank' && <Guide question={question} />}
          <Comment id={id} label={label} said={marks[id]?.comment} marking={marking} />
        </>
      ),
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
        submittedAt={submission.submittedAt}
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
      {children}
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
        <MarkingState marking={marking} />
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
