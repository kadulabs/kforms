import type { ChosenResults, ResultsToPublish } from '@kaduforms/api'
import {
  enoughForScores,
  isOfSomebody,
  type Question,
  questionsOf,
  type QuizPart,
  type SafeSummary,
} from '@kaduforms/core'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { publishResults, statusOf } from '../api.ts'
import { CheckProperty } from '../edit/fields.tsx'
import { FieldProblem } from '../invite/mailing-form.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { useInstitution } from '../pages/parts.tsx'
import { atTime } from '../when.ts'
import { isListening } from './results-preview.tsx'
import { BackToSummary } from './written.tsx'

const text = messages.publicResults
const { choose } = text
const longestText = 10_000

/** To choose which results anybody can read. */
export function ChoosePage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const {
    form,
    questions,
    quiz,
    chosen,
    quizParts = [],
    message = '',
    isPublished,
    ...picture
  } = useLoaderData<ResultsToPublish>()
  const navigate = useNavigate()
  const [marked, setMarked] = useState(() => new Set(chosen ?? questions.filter(isUsual).map(({ id }) => id)))
  // None of them at the beginning: not everybody wants to tell them.
  const [parts, setParts] = useState(quizParts)
  const [said, setSaid] = useState(message)
  const [problem, setProblem] = useState<string>()
  const [isMissing, setIsMissing] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  // In the order of the form, and without the ones that cannot be told any more.
  const seen = questions.map(({ id }) => id).filter((id) => marked.has(id))
  const isAll = seen.length === questions.length
  const mark = (next: Iterable<string>) => {
    setMarked(new Set(next))
    setIsMissing(false)
  }
  const publish = async (event: FormEvent) => {
    event.preventDefault()
    if (isPublishing) return
    const isAny =
      quiz && ((parts.includes('scores') && quiz.told.scores) || (parts.includes('hits') && quiz.told.hits))
    if (seen.length === 0 && !isAny) {
      setIsMissing(true)
      list.current!.querySelector<HTMLElement>('input:not([aria-disabled])')?.focus()
      return
    }
    setIsPublishing(true)
    try {
      await publishResults(slug, { questions: seen, quizParts: parts, message: said })
      sayNext({ text: isPublished ? text.done.changed : text.done.published })
      await navigate(`/manage/${slug}/results`)
    } catch (error) {
      setProblem(statusOf(error) === 422 ? text.nothing : text.failed)
      setIsPublishing(false)
    }
  }
  return (
    <main className="page page--list">
      <title>{`${text.publish} · ${title} · ${institution}`}</title>
      <BackToSummary />
      <div className="toolbar">
        <h2 className="toolbar__title">{text.publish}</h2>
      </div>
      <form className="releasing" noValidate onSubmit={(event) => void publish(event)}>
        <section className="block" aria-labelledby="which">
          <div className="block__bar">
            <h3 className="block__title" id="which">
              {choose.which}
            </h3>
            {questions.length > 0 && (
              <button
                type="button"
                className="link-button releasing__all"
                onClick={() => mark(isAll ? [] : questions.map(({ id }) => id))}
              >
                {isAll ? choose.none : choose.all}
              </button>
            )}
          </div>
          <div role="alert" className="releasing__missing">
            {isMissing && <FieldProblem id="missing">{choose.missing}</FieldProblem>}
          </div>
          <div className="releasing__pages" ref={list}>
            {quiz && (
              <QuizParts
                quiz={quiz}
                parts={parts}
                onChange={(next) => {
                  setParts(next)
                  setIsMissing(false)
                }}
              />
            )}
            {form.pages.map((page) => (
              <fieldset key={page.id} className="prop">
                <legend className="question__label">{page.title.trim() || messages.fill.questions}</legend>
                <div className="options">
                  {questionsOf([page]).map((question) => {
                    const told = questions.find(({ id }) => id === question.id)?.summary
                    return (
                      <CheckProperty
                        key={question.id}
                        label={question.label}
                        {...(told ? { help: whatIsNotSeen(question, told) } : { whyNot: whyNot(question) })}
                        isChecked={marked.has(question.id)}
                        onChange={(isChecked) =>
                          mark(
                            isChecked
                              ? [...marked, question.id]
                              : [...marked].filter((id) => id !== question.id),
                          )
                        }
                      />
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </section>
        <section className="block" aria-labelledby="say">
          <h3 className="block__title" id="say">
            {choose.say}
          </h3>
          <div className="props">
            <div className="prop">
              <label className="question__label" htmlFor="message">
                {choose.message}
              </label>
              <textarea
                className="input releasing__text"
                id="message"
                rows={5}
                maxLength={longestText}
                value={said}
                aria-describedby="message-help"
                onChange={({ target }) => setSaid(target.value)}
              />
              <p className="prop__help" id="message-help">
                {choose.messageHelp}
              </p>
            </div>
          </div>
        </section>
        <Preview chosen={{ questions: seen, quizParts: parts, message: said }} />
        <div>
          <div role="alert">{problem && <p className="notice notice--problem">{problem}</p>}</div>
          <div className="releasing__do">
            <button
              type="submit"
              className="button button--primary"
              aria-disabled={isPublishing || undefined}
            >
              {isPublishing ? choose.publishing : isPublished ? choose.publishChanges : text.publish}
            </button>
            <p>{whatIsPublished({ ...picture, isPublished })}</p>
          </div>
        </div>
      </form>
    </main>
  )
}

interface QuizPartsProps {
  quiz: NonNullable<ResultsToPublish['quiz']>
  parts: QuizPart[]
  onChange: (parts: QuizPart[]) => void
}

/** Of a questionnaire, what can be told besides what has been answered. */
function QuizParts({ quiz: { told, complete, pending }, parts, onChange }: QuizPartsProps) {
  const { state } = useManagedForm()
  const isOver = state === 'closed'
  const own = choose.quiz
  const why: Partial<Record<QuizPart, string>> = {
    ...(!told.scores && {
      scores:
        pending > 0
          ? own.pending(pending)
          : complete < enoughForScores
            ? own.few(enoughForScores)
            : own.alike,
    }),
    ...(!told.hits && { hits: own.noHits }),
  }
  const help = {
    scores: own.scoresHelp,
    hits: own.hitsHelp,
    right: isOver ? own.rightHelp : own.rightOpen,
  }
  return (
    <fieldset className="prop">
      <legend className="question__label">{own.title}</legend>
      <div className="options">
        {(['scores', 'hits', 'right'] as const).map((part) => (
          <CheckProperty
            key={part}
            label={own[part]}
            {...(why[part] ? { whyNot: why[part] } : { help: help[part] })}
            isChecked={parts.includes(part)}
            onChange={(isChecked) =>
              onChange(isChecked ? [...parts, part] : parts.filter((each) => each !== part))
            }
          />
        ))}
      </div>
    </fieldset>
  )
}

function whatIsPublished({
  isPublished,
  arrived,
  total,
  takenAt,
}: Pick<ResultsToPublish, 'isPublished' | 'arrived' | 'total' | 'takenAt'>): string {
  const count = messages.results.count(total)
  if (arrived > 0) return choose.asBefore(count, atTime(new Date(takenAt)))
  return isPublished ? choose.again(count) : choose.first
}

/** The numbers, the dates and the times say more of each person: they are only published if somebody wants to. */
const isUsual = ({ summary: { kind } }: ResultsToPublish['questions'][number]) =>
  kind !== 'numbers' && kind !== 'days' && kind !== 'times'

const hasUntold = (summary: SafeSummary): boolean => {
  switch (summary.kind) {
    case 'recommendation':
    case 'levels':
      return summary.levels.some(isHidden)
    case 'options':
      return summary.options.some(isHidden)
    case 'rows':
      return summary.rows.some(
        (row) => isHidden(row) || row.counts.some((count) => typeof count === 'string'),
      )
    case 'numbers':
    case 'days':
    case 'times':
      return summary.groups.some(isHidden)
    case 'order':
      return false
  }
}
const isHidden = ({ count }: { count: number | string }) => typeof count === 'string'

/** What has to be known of its results before publishing them. */
function whatIsNotSeen(question: Question, summary: SafeSummary): string {
  const other =
    'options' in question && question.options.find((option) => 'asksWhich' in option && option.asksWhich)
  return [
    ...(other ? [choose.other(other.label)] : []),
    ...(summary.kind === 'numbers' ? [choose.numbers] : []),
    ...(summary.kind === 'days' ? [choose.days[summary.unit]] : []),
    ...(summary.kind === 'times' ? [choose.times] : []),
    ...(hasUntold(summary) ? [choose.untold] : []),
  ].join(' ')
}

function whyNot(question: Question): string {
  const { type } = question
  if (type === 'text' || type === 'email' || type === 'file' || type === 'consent' || type === 'table')
    return choose.cannot[type]
  return isOfSomebody(question) ? choose.cannot.somebody : choose.cannot.few
}

/** How they will be seen, with what is being chosen. */
function Preview({ chosen }: { chosen: ChosenResults }) {
  const { slug } = useManagedForm()
  const frame = useRef<HTMLIFrameElement>(null)
  const [listening, setListening] = useState(0)
  useEffect(() => {
    const hear = ({ origin, source, data }: MessageEvent) => {
      // Each time that it is loaded.
      if (origin === location.origin && source === frame.current?.contentWindow && data === isListening)
        setListening((times) => times + 1)
    }
    addEventListener('message', hear)
    return () => removeEventListener('message', hear)
  }, [])
  const said = JSON.stringify(chosen)
  useEffect(() => {
    if (listening > 0) frame.current?.contentWindow?.postMessage(JSON.parse(said), location.origin)
  }, [listening, said])
  return (
    <section className="block releasing__seen" aria-labelledby="seen">
      <h3 className="block__title" id="seen">
        {choose.seen}
      </h3>
      {/* oxlint-disable-next-line react/iframe-missing-sandbox -- It is a page of this same server, and it needs the session. */}
      <iframe
        ref={frame}
        className="releasing__frame"
        src={`/manage/${slug}/public-results/preview`}
        title={choose.frame}
      />
    </section>
  )
}
