import type { Asked } from '@kaduforms/api'
import {
  type AnswerProblem,
  type Block,
  calculationOf,
  checkPage,
  type Form,
  isCalculated,
  type Page,
  problemText,
  type Question,
} from '@kaduforms/core'
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { useChoice } from '../reading/choice.ts'
import { ListenButton } from '../reading/listen-button.tsx'
import { hush, useAloud, useCanSpeak } from '../reading/speech.ts'
import { useAfterPress } from './after-press.ts'
import { useArrivals } from './arrivals.ts'
import { blockClass, NoticeMark } from './notice.tsx'
import { Picture } from './picture.tsx'
import { Attempt, type Practice } from './practice.tsx'
import { isHelpOpen, MoreHelp } from './more-help.tsx'
import { LongText } from './rich-text.tsx'
import { Handouts } from './handouts.tsx'
import { VideoFigure } from './video.tsx'
import { fieldId, QuestionField } from './question.tsx'
import { SendButton, SendProblemText, type Sending, Waiting } from './send-button.tsx'
import type { Going, Way } from './steps.ts'
import { linesOf } from './width.ts'
import { offeredIn, toValues, type Written } from './written.ts'

interface Props {
  /** Also with what is not seen. */
  whole: Form
  way: Way
  page: Page
  step: number
  written: Written
  /** The same, with the files that are on their way. */
  seen: Written
  onWrite: (written: Written) => void
  /** If each answer can be checked before sending them. */
  practice?: Practice | undefined
  /** What has to be corrected: why, by question. */
  asked?: Asked | undefined
  /** If this is the last step, what goes before its button. */
  beforeSending?: ReactNode
  sending: Sending
  onSend: () => void
}

export function PageStep(props: Props) {
  const { whole, way, page, step, written, seen, onWrite, practice, asked, beforeSending, sending, onSend } =
    props
  const { fill: text, language } = useWords()
  const langOf = useLang()
  const { form, hasReview, last } = way
  const navigate = useNavigate()
  // Who comes from the review to change something goes back to it.
  const going = useLocation().state as Going | null
  const wantsReview = going?.toReview === true
  useEffect(() => {
    const goal = going?.question
    if (!goal) return
    focusField(goal)
    document
      .getElementById(fieldId({ id: goal }))
      ?.closest('.question')
      ?.scrollIntoView({ block: 'center' })
  }, [going])
  // If there are now other pages after this one, they have to be seen before.
  const pagesNow = form.pages.map(({ id }) => id).join(' ')
  const [pagesBefore] = useState(pagesNow)
  const toReview = wantsReview && pagesNow === pagesBefore
  const arrivals = useArrivals(page)
  const lines = useMemo(() => linesOf(whole.pages.find(({ id }) => id === page.id) ?? page), [whole, page])
  const summary = useRef<HTMLDivElement>(null)
  /** What does not let go on. */
  const wall = useRef<HTMLElement>(null)
  // The errors are not said while somebody is writing for the first time, but when they leave the question.
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const [attempts, setAttempts] = useState(0)
  const [lastLeft, setLastLeft] = useState<string>()
  const afterPress = useAfterPress()

  const found = checkPage(page, toValues(form, seen)).problems
  const problems = new Map(
    found.flatMap((problem) => (problem.question === undefined ? [] : [[problem.question, problem]])),
  )
  const stop = found.find(({ code }) => code === 'stopped')?.block
  /** Nobody has written anything in its place. */
  const isProposal = (question: Question) =>
    calculationOf(question) !== undefined && !`${written[question.id] ?? ''}`.trim()
  const problemOf = (question: Question) => {
    const problem = problems.get(question.id)
    if (!problem) return undefined
    // Nobody writes what is calculated: it is wrong with what they have already answered.
    if (attempts > 0 || isCalculated(question)) return problem
    // It was right when it was chosen: somebody else has taken the last place.
    if (problem.code === 'full') return problem
    return left.has(question.id) || isProposal(question) ? wrongIn(problem) : undefined
  }

  useEffect(() => {
    // What can be corrected goes first.
    if (attempts > 0) (summary.current ?? wall.current)?.focus()
  }, [attempts])

  const canSpeak = useCanSpeak(form.language)
  const { hasVoice } = useChoice()
  const aloud = useAloud()
  // The voice does not go on without its page.
  useEffect(() => {
    addEventListener('pagehide', hush)
    return () => {
      removeEventListener('pagehide', hush)
      hush()
    }
  }, [])
  useEffect(() => {
    if (aloud?.question) document.querySelector('.question--aloud')?.scrollIntoView({ block: 'nearest' })
  }, [aloud])

  const next = (event: FormEvent) => {
    event.preventDefault()
    if (found.length > 0) setAttempts(attempts + 1)
    else if (hasReview) void navigate(`?step=${toReview ? last : step + 1}`)
    else onSend()
  }
  const leave = ({ id }: Question) =>
    afterPress(() => {
      setLeft((before) => new Set(before).add(id))
      setLastLeft(id)
    })
  const write = ({ id }: Question, value: unknown) => {
    onWrite({ ...written, [id]: value })
    setLastLeft(undefined)
    practice?.changed(id)
    arrivals.answered(id)
  }

  /** What is read before the first block. */
  const aboveIt = () => [
    ...(step === 1 ? [form.title, form.description] : []),
    page.title,
    page.description,
    isHelpOpen(page.id) ? page.moreHelp : undefined,
  ]
  const questions = page.blocks.flatMap((block) => block.questions)
  const toAnnounce = questions.find(({ id, type }) => {
    const problem = problems.get(id)
    // The files say it by themselves.
    return id === lastLeft && type !== 'file' && problem && wrongIn(problem)
  })
  const announced = toAnnounce && problemOf(toAnnounce)
  const toCorrect = attempts > 0 ? questions.filter(({ id }) => problems.has(id)) : []
  return (
    <form noValidate onSubmit={next}>
      {/* It is there from the beginning, because a reader only says what changes inside. */}
      <p className="visually-hidden" role="status">
        {announced && `${toAnnounce.label}: ${problemText(announced, toAnnounce, language)}`}
      </p>
      <p className="visually-hidden" role="status">
        {arrivals.said}
      </p>
      {toCorrect.length > 0 && (
        <div className="error-summary" ref={summary} tabIndex={-1} role="group" aria-labelledby="to-correct">
          <h3 id="to-correct">
            <Icon name="alert" />
            {text.toCorrect(toCorrect.length)}
          </h3>
          <ul>
            {toCorrect.map((question) => (
              <li key={question.id}>
                <a
                  href={`#${fieldId(question)}`}
                  onClick={(event) => {
                    event.preventDefault()
                    focusField(question.id)
                  }}
                >
                  <span lang={langOf(question.label)}>{question.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {page.description && (
        <LongText className="page__description" text={page.description} marks={page.format?.description} />
      )}
      <MoreHelp part={page.id} name={page.title} text={page.moreHelp} marks={page.format?.moreHelp} />
      {page.blocks.map((block, index) => (
        <section
          key={block.id}
          className={[
            blockClass(block),
            aloud?.block === block.id && 'block--aloud',
            arrivals.blocks.includes(block) && 'block--new',
          ]
            .filter(Boolean)
            .join(' ')}
          {...((block.title || block.notice) && {
            'aria-labelledby': [block.notice && `notice-${block.id}`, block.title && `block-${block.id}`]
              .filter(Boolean)
              .join(' '),
          })}
          {...(block.id === stop && { ref: wall, tabIndex: -1 })}
        >
          <NoticeMark block={block} />
          <BlockHead block={block}>
            {canSpeak && hasVoice && (
              <ListenButton
                block={block}
                language={form.language}
                before={index === 0 ? aboveIt : () => []}
                isAloud={aloud?.block === block.id}
              />
            )}
          </BlockHead>
          {block.description && (
            <LongText
              className="block__description"
              text={block.description}
              marks={block.format?.description}
            />
          )}
          <MoreHelp part={block.id} name={block.title} text={block.moreHelp} marks={block.format?.moreHelp} />
          {block.image && <Picture image={block.image} />}
          {block.video && <VideoFigure video={block.video} />}
          {block.documents && <Handouts documents={block.documents} />}
          <div className="questions">
            {block.questions.map((question) => (
              <QuestionField
                key={question.id}
                question={question}
                value={offeredIn(question, written[question.id])}
                problem={problemOf(question)}
                isAloud={aloud?.question === question.id}
                isNew={arrivals.questions.includes(question)}
                line={lines.get(question.id)}
                onChange={(value) => write(question, value)}
                onLeave={() => leave(question)}
                asked={asked?.[question.id]}
                note={
                  practice?.has(question) && (
                    <Attempt
                      question={question}
                      practice={practice}
                      value={toValues(form, seen)[question.id]}
                      onWrong={() => leave(question)}
                    />
                  )
                }
              />
            ))}
          </div>
        </section>
      ))}
      {!hasReview && beforeSending}
      <SendProblemText {...sending} />
      {!hasReview && <Waiting {...sending} />}
      <div className="form-actions">
        {step > 1 && !wantsReview && (
          <Link className="button" to={`?step=${step - 1}`}>
            <Icon name="left" />
            {text.back}
          </Link>
        )}
        {hasReview ? (
          <button className="button button--primary" type="submit">
            {toReview ? text.toReview : text.next}
            <Icon name="right" />
          </button>
        ) : (
          <SendButton {...sending} />
        )}
      </div>
    </form>
  )
}

/** What is wrong of it, without what is only missing: that can still be answered. */
function wrongIn(problem: AnswerProblem): AnswerProblem | undefined {
  if (problem.code === 'missing' || problem.code === 'missing-rows') return undefined
  if (!problem.cells) return problem
  const cells = problem.cells.filter(({ code }) => code !== 'missing')
  return cells.length > 0 ? { ...problem, cells } : undefined
}

/** Its title, and at its side the button to listen to it, if there is one. */
function BlockHead({ block: { id, title }, children }: { block: Block; children: ReactNode }) {
  const langOf = useLang()
  const heading = title && (
    <h3 className="block__title" id={`block-${id}`} lang={langOf(title)}>
      {title}
    </h3>
  )
  if (!children) return heading
  return (
    <div className="block__bar">
      {heading}
      {children}
    </div>
  )
}

export function focusField(id: string) {
  const field = document.getElementById(fieldId({ id }))
  // It can be the one of «other», that is under the options, or a row that has no answer.
  const wrong = field
    ?.closest('.question')
    ?.querySelector<HTMLElement>(':is(input, select, textarea)[aria-invalid], [aria-invalid] input')
  ;(wrong ?? field)?.focus()
}
