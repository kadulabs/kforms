import {
  type AnswerToCorrect,
  canEdit,
  type Corrections,
  type MarkChange,
  type SameAnswers,
} from '@kaduforms/api'
import {
  type Answer,
  formatNumber,
  pointsOf,
  type Question,
  type QuestionScore,
  type SentFile,
  withPoints,
} from '@kaduforms/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLoaderData, useLocation, useRevalidator } from 'react-router'
import { acceptAnswer, filesReceived, markAnswer } from '../api.ts'
import { CheckProperty } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Given, RightAnswer, verdictIcons } from '../pages/marked-answer.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { useWords } from '../words/reading-in.tsx'
import { useManagedForm } from './form-layout.tsx'
import { Comment, GivenBy, goTo, Guide, MarkingState, moveOn, Points } from './giving.tsx'
import { type Marking, useMarking } from './marking.ts'
import { NothingYet } from './nothing-yet.tsx'
import { type Notice, NoticeLine } from './notice-line.tsx'
import { addressOfQuestion, type isPicked, QuestionQueue } from './question-queue.tsx'
import { Views } from './views.tsx'

const text = messages.byQuestion
/** The ones that are seen at first, and how many more each time. */
const step = 100
const longestAccepted = 500
/** With what somebody goes on correcting, one question after another. */
const isGoingOn = { isCorrecting: true }
type Arrival = Partial<typeof isGoingOn & typeof isPicked> | null

type Current = NonNullable<Corrections['current']>
type Found = Omit<Corrections, 'current'> & { current: Current }

/** What everybody has answered to a question of a questionnaire, to correct all of them one after another. */
export function ByQuestionPage() {
  const institution = useInstitution()
  const { title } = useManagedForm()
  const found = useLoaderData<Found>()
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      {found.total === 0 ? <NothingYet /> : <ByQuestion key={found.current.id} {...found} />}
    </main>
  )
}

const markOf = ({ own, number }: AnswerToCorrect, { marks }: Marking): QuestionScore => {
  const points = marks[number]?.points
  return points === undefined ? own : withPoints(own, points)
}

function ByQuestion({ total, questions, current }: Found) {
  const { slug } = useManagedForm()
  const { id, variants, answers = [], same } = current
  const [question] = variants as [Question]
  const send = useCallback(
    (number: string, change: MarkChange) => markAnswer(slug, number, id, change),
    [id, slug],
  )
  const marking = useMarking({
    marks: Object.fromEntries(answers.map(({ number, mark = {} }) => [number, mark])),
    send,
  })
  const pending = answers.filter((each) => markOf(each, marking).verdict === 'pending')
  // What has just been corrected is already said in the list of questions.
  const now = questions.map((each) => (each.id === id && !same ? { ...each, pending: pending.length } : each))
  const left = now.filter((each) => each.pending > 0)
  const next = now[now.findIndex((each) => each.id === id) + 1]
  const place = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { notice, accept } = useAccepting(current)
  const arrival = useRef(useLocation().state as Arrival)
  const first = pending[0]?.number
  useEffect(() => {
    if (arrival.current?.isCorrecting && first) goTo(first)
    else if (arrival.current?.isCorrecting || arrival.current?.isPicked)
      heading.current?.focus({ preventScroll: true })
    arrival.current = null
  })
  return (
    <>
      <div className="toolbar toolbar--views">
        <h2 className="toolbar__title">{messages.results.count(total)}</h2>
        <Views current="correct" />
        <p className="toolbar__facts">
          {left.length > 0 && (
            <span>
              {text.left(
                left.reduce((sum, each) => sum + each.pending, 0),
                left.length,
              )}
            </span>
          )}
        </p>
      </div>
      <div className="batching">
        <QuestionQueue questions={now} current={id} />
        <div ref={place} onKeyDown={(event) => moveOn(event, place)} role="presentation">
          <NoticeLine notice={notice} />
          <section className="block" aria-labelledby="now">
            <h3 className="block__title" id="now" ref={heading} tabIndex={-1}>
              {question.label} <Worth question={question} />
            </h3>
            {same ? (
              <Together question={question} variants={variants} same={same} onAccept={accept} />
            ) : (
              <OneByOne question={question} variants={variants} answers={answers} marking={marking} />
            )}
            <Blank questions={questions} id={id} />
          </section>
          <div className="picked picked--score" role="group" aria-label={text.thisQuestion}>
            {same ? (
              <p>{text.alone}</p>
            ) : (
              <p role="status">
                {pending.length > 0 ? (
                  <>
                    <strong>{text.missing(pending.length)}</strong> {text.of(answers.length)}
                  </>
                ) : (
                  messages.correcting.noneLeft
                )}
              </p>
            )}
            <MarkingState marking={marking} />
            {pending.length > 0 && <p className="picked__hint picked__keys">{text.keys}</p>}
            <div className="picked__do">
              {next ? (
                <Link
                  className="button button--primary picked__next"
                  to={addressOfQuestion(slug, next.id)}
                  state={isGoingOn}
                >
                  {text.next}
                  <Icon name="right" />
                </Link>
              ) : (
                <p className="picked__hint">{text.isLast}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

function Worth({ question }: { question: Question }) {
  const { fill } = useWords()
  const points = pointsOf(question)
  return <span className="question__points">{fill.points(formatNumber(points), points === 1)}</span>
}

const Blank = ({ questions, id }: { questions: Corrections['questions']; id: string }) => {
  const blank = questions.find((each) => each.id === id)?.blank ?? 0
  return blank > 0 && <p className="batch__blank">{text.blank(blank)}</p>
}

/** It was asked in another way: what is right can have been another thing. */
function Before({ variants, variant }: { variants: Question[]; variant: number }) {
  if (variant === 0) return null
  const { label } = variants[variant]!
  return <span>{label === variants[0]!.label ? text.before : text.beforeWith(label)}</span>
}

interface OneByOneProps {
  question: Question
  variants: Question[]
  answers: AnswerToCorrect[]
  marking: Marking
}

/** The ones that a person corrects. It is not said whose each one is, unless somebody asks for it. */
function OneByOne({ question, variants, answers, marking }: OneByOneProps) {
  const { slug } = useManagedForm()
  const pendingNow = () =>
    new Set(answers.filter((each) => markOf(each, marking).verdict === 'pending').map(({ number }) => number))
  // The one that is corrected does not go away: the next one would take its place under the pointer.
  const [chosen, setChosen] = useState(() => {
    const found = pendingNow()
    return found.size > 0 ? found : undefined
  })
  const [hasNames, setHasNames] = useState(false)
  const [most, setMost] = useState(step)
  const places = new Map(answers.map(({ number }, index) => [number, index + 1]))
  const found = answers.filter(({ number }) => !chosen || chosen.has(number))
  const nameOfFile = ({ name }: SentFile, index: number) => text.file(index + 1, name)
  if (answers.length === 0) return <p className="batch__none">{text.nobody}</p>
  return (
    <>
      <div className="batch__about">
        <Guide question={question} />
        <div className="batch__tools">
          <CheckProperty
            label={text.onlyPending}
            isChecked={chosen !== undefined}
            onChange={(isOnly) => setChosen(isOnly ? pendingNow() : undefined)}
          />
          <CheckProperty label={text.withNames} isChecked={hasNames} onChange={setHasNames} />
        </div>
      </div>
      {found.length === 0 && <p className="batch__none">{messages.correcting.noneLeft}</p>}
      <ol className="batch">
        {found.slice(0, most).map((each) => {
          const { number, variant, answer, own, person, isReleased } = each
          const label = hasNames ? (person ?? number) : text.answer(places.get(number)!)
          const shared = { id: number, own: own.points, marking }
          return (
            <li key={number} className="batch__item">
              <div className="batch__said">
                <Given
                  question={variants[variant]!}
                  answer={answer as Answer}
                  mark={own}
                  filesAt={filesReceived(slug, number)}
                  nameOfFile={hasNames ? undefined : nameOfFile}
                />
                <p className="batch__who">
                  {hasNames ? (
                    <>
                      <Link to={`/manage/${slug}/submissions/${number}`}>{label}</Link>
                      {person && <span>{number}</span>}
                    </>
                  ) : (
                    <span>{label}</span>
                  )}
                  <Before variants={variants} variant={variant} />
                  {isReleased && (
                    <span className="batch__released">
                      <Icon name="show" />
                      {text.isReleased}
                    </span>
                  )}
                </p>
                <GivenBy {...shared} said={marking.marks[number]} />
              </div>
              <Points {...shared} label={label} mark={markOf(each, marking)} />
              <Comment id={number} label={label} said={marking.marks[number]?.comment} marking={marking} />
            </li>
          )
        })}
      </ol>
      {found.length > most && (
        <button type="button" className="link-button batch__more" onClick={() => setMost(most + step)}>
          {text.more(Math.min(step, found.length - most))}
        </button>
      )}
    </>
  )
}

/** To say that something that nobody had thought of is also right. */
function useAccepting({ id, variants }: Current) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useState<Notice>()
  const [points, ...others] = new Set(variants.map(pointsOf))
  const accept = async (answer: string, isAccepted: boolean) => {
    try {
      const { changed } = await acceptAnswer(slug, id, { answer, isAccepted })
      await revalidate()
      const scores = text.scores(isAccepted, changed, others.length === 0 ? points : undefined)
      setNotice({
        text: (isAccepted ? text.accepted : text.rejected)(answer, scores),
        undo: () => accept(answer, !isAccepted),
      })
    } catch {
      setNotice({ text: text.notAccepted, isProblem: true })
    }
  }
  return { notice, accept }
}

interface AcceptProps {
  answer: string
  /** Whether it is right only because somebody has said it here. */
  isAccepted: boolean
  onAccept: (answer: string, isAccepted: boolean) => void
}

const Accept = ({ answer, isAccepted, onAccept }: AcceptProps) =>
  // What is longer is not a way of writing what is right.
  answer.length <= longestAccepted && (
    <button type="button" className="button" onClick={() => onAccept(answer, !isAccepted)}>
      {isAccepted ? text.reject : text.accept}
      <span className="visually-hidden"> «{answer}»</span>
    </button>
  )

interface TogetherProps extends Pick<AcceptProps, 'onAccept'> {
  question: Question
  variants: Question[]
  same: SameAnswers[]
}

/** The ones that are corrected by themselves: what people have said, and how many of them. */
function Together({ question, variants, same, onAccept }: TogetherProps) {
  // Who only corrects does not change what is right.
  const mayAccept = canEdit(useManagedForm().role) && question.type === 'text'
  const found = same.map((each) => ({
    ...each,
    mark: each.points === undefined ? each.own : withPoints(each.own, each.points),
  }))
  const groups = (['wrong', 'partly', 'right'] as const)
    .map((verdict) => ({ verdict, alike: found.filter(({ mark }) => mark.verdict === verdict) }))
    .filter(({ alike }) => alike.length > 0)
  return (
    <>
      <div className="batch__about">
        <RightAnswer question={question} hasAnswer={false} />
        {question.type === 'text' && (
          <p className="result__says">
            {text.together} {mayAccept && text.ifAccepted}
          </p>
        )}
      </div>
      {groups.length === 0 && <p className="batch__none">{text.nobody}</p>}
      {groups.map(({ verdict, alike }) => (
        <section key={verdict} aria-labelledby={`batch-${verdict}`}>
          <h4 className="batch__title" id={`batch-${verdict}`}>
            <span className={`verdict verdict--${verdict}`}>
              <Icon name={verdictIcons[verdict]} />
              {text.verdicts[verdict]}
            </span>
          </h4>
          <ul className="batch">
            {alike.map(({ variant, answer, mark, total, points, isAccepted = false }) => (
              <li key={JSON.stringify([variant, answer, points])} className="batch__item batch__item--same">
                <div className="batch__said">
                  <Given
                    question={variants[variant]!}
                    answer={answer as Answer}
                    mark={mark}
                    filesAt={undefined}
                  />
                  <p className="batch__who">
                    <span>{text.people(total)}</span>
                    {points !== undefined && <span>{text.byHand}</span>}
                    <Before variants={variants} variant={variant} />
                  </p>
                </div>
                {verdict === 'partly' && (
                  <span className="batch__points">
                    {messages.correcting.of(formatNumber(mark.points!), formatNumber(mark.of))}
                  </span>
                )}
                {mayAccept && points === undefined && (isAccepted || verdict === 'wrong') && (
                  <Accept answer={answer as string} isAccepted={isAccepted} onAccept={onAccept} />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
