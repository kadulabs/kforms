import {
  type Answers,
  type Answer,
  answerLines,
  dayIn,
  type Form,
  onDay,
  type Page,
  proposalOf,
  type Question,
  questionsOf,
  scaleOf,
  type Score,
  seenWith,
  type SentFile,
  type Timetable,
} from '@kaduforms/core'
import type { ReactNode } from 'react'
import { endsText } from '../fill/ends.ts'
import { Sessions } from '../fill/sessions.tsx'
import { Terms } from '../fill/terms.tsx'
import { chosenIn, type Matrix } from '../fill/written.ts'
import { useLang, useWords } from '../words/reading-in.tsx'
import { FileList, OnlyFormulas, optionThatSays } from './answer-parts.tsx'
import { GivenRows } from './given-rows.tsx'
import { type GivingOf, MarkedAnswer, Remark } from './marked-answer.tsx'
import { useInstallation } from './parts.tsx'

/** All the answers of a form, with a block for each page. What did not appear is not here either. */
export function AnswerPages({ level = 3, ...props }: AnswerPagesProps) {
  const { answers, score, submittedAt } = props
  const { fill: text } = useWords()
  const { timeZone } = useInstallation()
  const form = onDay(props.form, dayIn(timeZone, new Date(submittedAt)))
  const langOf = useLang()
  const Heading = `h${level}` as const
  return seenWith(form, answers).pages.map((page) => (
    <section
      key={page.id}
      className={score?.questions ? 'block block--marked' : 'block'}
      aria-labelledby={`page-${page.id}`}
    >
      <Heading className="block__title" id={`page-${page.id}`} lang={langOf(page.title)}>
        {page.title.trim() || text.questions}
      </Heading>
      <AnswerList {...props} page={page} />
    </section>
  ))
}

interface AnswerPagesProps {
  form: Form
  answers: Answers
  /** What is calculated with the day is calculated with that one. */
  submittedAt: string
  /** Of a questionnaire. With its questions, it is said whether each answer is right. */
  score?: Score | undefined
  /** What a person says of each one, by question. */
  comments?: Record<string, string> | undefined
  /** For who corrects it. */
  givingOf?: GivingOf | undefined
  /** What else there is to say of an answer, for who reviews a request. */
  notesOf?: ((question: Question) => ReactNode) | undefined
  /** Where its files are, if they can be downloaded. */
  filesAt?: string | undefined
  /** The ones that are still on their way. */
  pending?: ReadonlySet<string> | undefined
  /** Of its headings. */
  level?: 2 | 3
}

interface AnswerListProps extends Pick<
  AnswerPagesProps,
  'answers' | 'score' | 'comments' | 'givingOf' | 'notesOf' | 'filesAt' | 'pending'
> {
  page: Page
}

/** The questions of a page, each one with what was answered. */
export function AnswerList({
  page,
  answers,
  score,
  comments,
  givingOf,
  notesOf,
  filesAt,
  pending,
}: AnswerListProps) {
  const { unanswered, language } = useWords()
  return (
    <dl>
      {questionsOf([page]).map((question) => {
        const answer = answers[question.id]
        const mark = score?.questions?.find(({ id }) => id === question.id)
        const notes = notesOf?.(question)
        return (
          <div
            key={question.id}
            className={`answer${mark && givingOf ? ' answer--giving' : ''}${question.type === 'table' ? ' answer--whole' : ''}`}
          >
            <dt>
              <OnlyFormulas text={question.label} marks={question.format?.label} />
            </dt>
            {mark ? (
              <MarkedAnswer
                question={question}
                answer={answer}
                mark={mark}
                giving={givingOf?.(question, mark)}
                filesAt={filesAt}
              />
            ) : answer === undefined ? (
              <dd className="answer__none">{unanswered}</dd>
            ) : isOfParts(question) ? (
              <dd>
                <AnswerValue question={question} answer={answer} filesAt={filesAt} pending={pending} />
              </dd>
            ) : (
              <>
                {answerLines(question, answer, language).map((line) => (
                  <dd key={line}>
                    <OnlyFormulas text={line} marks={optionThatSays(question, line)?.format?.label} />
                  </dd>
                ))}
                <Ends question={question} />
                <Changed question={question} answer={answer} />
                {question.type === 'consent' && question.help && (
                  <dd className="answer__terms">
                    <Terms text={question.help} marks={question.format?.help} />
                  </dd>
                )}
              </>
            )}
            {notes && <dd className="answer__more">{notes}</dd>}
            {comments?.[question.id] && (
              <dd>
                <Remark text={comments[question.id]!} />
              </dd>
            )}
          </div>
        )
      })}
    </dl>
  )
}

/** It is not seen as some lines of text. */
const isOfParts = ({ type }: Question) =>
  type === 'matrix' || type === 'table' || type === 'schedule' || type === 'file'

interface ValueProps {
  question: Question
  /** Nothing if it has not been answered. */
  answer: Answer | undefined
  filesAt: string | undefined
  pending?: ReadonlySet<string> | undefined
}

/** Only what was answered. */
export function AnswerValue({ question, answer, filesAt, pending }: ValueProps) {
  const { unanswered, language } = useWords()
  if (answer === undefined) return <p className="answer__none">{unanswered}</p>
  if (question.type === 'matrix') return <RowList question={question} answer={answer} />
  if (question.type === 'table') return <GivenRows question={question} answer={answer} />
  if (question.type === 'schedule') {
    // The last one says how much it is, and so do its dates.
    const lines = answerLines(question, answer, language).slice(0, -1)
    return (
      <>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <Sessions question={question} answer={answer as Timetable} />
      </>
    )
  }
  if (question.type === 'file')
    return <FileList files={answer as SentFile[]} at={filesAt} pending={pending} />
  return answerLines(question, answer, language).map((line) => (
    <p key={line}>
      <OnlyFormulas text={line} marks={optionThatSays(question, line)?.format?.label} />
    </p>
  ))
}

/** Its rows, each one with its option. */
function RowList({ question, answer }: { question: Matrix; answer: Answer }) {
  const { unanswered } = useWords()
  const langOf = useLang()
  const chosen = new Map(Object.entries(chosenIn(question, answer)))
  return (
    <dl className="answer__rows">
      {question.rows.map(({ id, label }) => {
        const option = question.options.find((each) => each.id === chosen.get(id))
        return (
          <div key={id}>
            <dt lang={langOf(label)}>{label}</dt>
            {option ? (
              <dd lang={langOf(option.label)}>{option.label}</dd>
            ) : (
              <dd className="answer__none">{unanswered}</dd>
            )}
          </div>
        )
      })}
    </dl>
  )
}

/** What was calculated, where somebody has put another thing. */
function Changed({ question, answer }: { question: Question; answer: Answer }) {
  const { fill: text, language } = useWords()
  const proposal = proposalOf(question)
  return (
    proposal !== undefined &&
    proposal !== answer && (
      <dd className="answer__note">{text.proposal(answerLines(question, proposal, language).join(' '))}</dd>
    )
  )
}

/** What the number means, if its question says it. */
function Ends({ question }: { question: Question }) {
  const words = useWords()
  const scale = scaleOf(question)
  const ends = scale && endsText(scale, words)
  return ends && <dd className="answer__note">{ends}</dd>
}
