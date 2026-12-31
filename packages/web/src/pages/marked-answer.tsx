import {
  type Answer,
  answerLines,
  formatNumber,
  type Question,
  type QuestionScore,
  rightText,
  type Score,
  type SentFile,
  type Verdict,
  wordsOf,
} from '@kaduforms/core'
import type { ReactNode } from 'react'
import { LongText } from '../fill/rich-text.tsx'
import { chosenIn, type Matrix } from '../fill/written.ts'
import { useLang, useWords } from '../words/reading-in.tsx'
import { FileList, type FileListProps, OnlyFormulas, optionThatSays } from './answer-parts.tsx'
import { Icon, type IconName } from './parts.tsx'

export const verdictIcons: Record<Verdict, IconName> = {
  right: 'hit',
  partly: 'partly',
  wrong: 'missed',
  blank: 'missed',
  pending: 'pending',
}

/** The points of what somebody has answered: which ones are right, if it is known, or what a person has to read. */
export function ScoreText({ score: { points, of, pending, questions } }: { score: Score }) {
  const { fill, language, marks: text } = useWords()
  const number = (value: number) => formatNumber(value, language)
  const countOf = (verdict: Verdict) => questions?.filter((each) => each.verdict === verdict).length ?? 0
  const counts = (['right', 'partly', 'wrong', 'blank'] as const).flatMap((verdict) =>
    countOf(verdict) > 0 ? [text.counts[verdict](countOf(verdict))] : [],
  )
  return (
    <div className="score">
      {of > 0 && (
        <p className="score__value">
          <strong>{number(points)}</strong> {(pending ? text.soFar : text.of)(number(of))}
        </p>
      )}
      {pending ? (
        <p className="score__more">
          {text.pending(pending.questions, fill.points(number(pending.points), pending.points === 1))}
        </p>
      ) : (
        counts.length > 0 && <p className="score__more">{wordsOf(language).and(counts)}.</p>
      )}
    </div>
  )
}

/** What who corrects an answer has instead of its points and of what is said of it. */
interface Giving {
  points: ReactNode
  /** Under them. */
  by: ReactNode
  /** At the end. */
  notes: ReactNode
  /** By itself it was right, although it has been given fewer points: which one was right is already said. */
  isRight: boolean
}
export type GivingOf = (question: Question, mark: QuestionScore) => Giving

interface MarkedProps {
  /** With what can be known of its right answer. */
  question: Question
  answer: Answer | undefined
  mark: QuestionScore
  giving?: Giving | undefined
  filesAt: string | undefined
  /** Without it, the one that each file has. */
  nameOfFile?: FileListProps['nameOf']
}

/** Whether it is right and its points, what was answered, what is said of it, which one was right, and why. */
export function MarkedAnswer({ question, answer, mark, giving, filesAt }: MarkedProps) {
  const { language, marks: text } = useWords()
  const { verdict, points, of } = mark
  const number = (value: number) => formatNumber(value, language)
  return (
    <dd className="result">
      <div className="result__head">
        <VerdictName verdict={verdict} />
        {giving?.points ?? (
          <span className="result__points">
            {points === undefined ? <Worth points={of} /> : text.given(number(points), number(of), of === 1)}
          </span>
        )}
      </div>
      {giving?.by}
      {answer !== undefined && <Given question={question} answer={answer} mark={mark} filesAt={filesAt} />}
      {!giving && <Said question={question} />}
      {verdict !== 'right' && !giving?.isRight && (
        <RightAnswer question={question} hasAnswer={answer !== undefined} />
      )}
      {giving ? giving.notes : <WhyRight question={question} />}
    </dd>
  )
}

/** What a person says of an answer, or of all of them. It does not say who: it can be somebody that its reader does not know. */
export function Remark({ text: said }: { text: string }) {
  const { marks: text } = useWords()
  return (
    <div className="remark">
      <p className="remark__who">{text.comment}</p>
      <p className="remark__said">{said}</p>
    </div>
  )
}

/** Always with its drawing: it is never only a colour. */
export function VerdictName({ verdict }: { verdict: Verdict }) {
  const { marks: text } = useWords()
  return (
    <span className={`verdict verdict--${verdict}`}>
      <Icon name={verdictIcons[verdict]} />
      {text.verdicts[verdict]}
    </span>
  )
}

const keyOf = (question: Question) => ('answerKey' in question ? question.answerKey : undefined)

/** The messages of what was chosen. */
export function Said({ question }: { question: Question }) {
  const langOf = useLang()
  const key = keyOf(question)
  const messages = key && 'messages' in key ? Object.entries(key.messages ?? {}) : []
  return messages.map(([option, message]) => (
    <p key={option} className="result__says" lang={langOf(message)}>
      {message}
    </p>
  ))
}

/** The explanation, if there is one. */
export function WhyRight({ question }: { question: Question }) {
  const { explanation, format } = keyOf(question) ?? {}
  return explanation && <LongText className="result__says" text={explanation} marks={format?.explanation} />
}

function Worth({ points }: { points: number }) {
  const { fill, language } = useWords()
  return fill.points(formatNumber(points, language), points === 1)
}

/** What was answered. When a part of it is right, which one. */
export function Given({
  question,
  answer,
  mark: { verdict, parts },
  filesAt,
  nameOfFile,
}: Omit<MarkedProps, 'giving'> & { answer: Answer }) {
  const { language } = useWords()
  const langOf = useLang()
  const shown = verdict === 'right' ? undefined : parts
  if (question.type === 'matrix') return <Rows question={question} answer={answer} parts={parts} />
  if (question.type === 'file')
    return <FileList files={answer as SentFile[]} at={filesAt} nameOf={nameOfFile} />
  const lines = answerLines(question, answer, language)
  if (question.type === 'ranking')
    return (
      <ol className="result__order">
        {(answer as string[]).map((id) => {
          const { label = id, format } = question.options.find((option) => option.id === id) ?? {}
          return (
            <li key={id} lang={langOf(label)}>
              <OnlyFormulas text={label} marks={format?.label} />
              <Part isRight={shown?.[id]} />
            </li>
          )
        })}
      </ol>
    )
  return lines.map((line, index) => {
    const option = optionThatSays(question, line)
    const chosen = question.type === 'choices' ? (answer as { option: string }[])[index]?.option : undefined
    return (
      <p key={line} className="result__given" lang={option && langOf(line)}>
        <OnlyFormulas text={line} marks={option?.format?.label} />
        <Part isRight={chosen && lines.length > 1 ? shown?.[chosen] : undefined} />
      </p>
    )
  })
}

function Part({ isRight }: { isRight: boolean | undefined }) {
  const { marks: text } = useWords()
  if (isRight === undefined) return null
  return (
    <span className="result__part">
      <Icon name={isRight ? 'hit' : 'missed'} />
      <span className="visually-hidden"> {isRight ? text.isRight : text.isNotRight}</span>
    </span>
  )
}

interface RowsProps {
  question: Matrix
  answer: Answer
  parts: Record<string, boolean> | undefined
}

/** Its rows, each one with its option. Under one that is not right, which one it was, if it can be known. */
function Rows({ question, answer, parts }: RowsProps) {
  const { unanswered, marks: text } = useWords()
  const langOf = useLang()
  const chosen = new Map(Object.entries(chosenIn(question, answer)))
  const labelOf = (id: string | undefined) => question.options.find((option) => option.id === id)?.label
  const right = question.answerKey?.right ?? {}
  return (
    <dl className="answer__rows">
      {question.rows.map(({ id, label }) => {
        const given = labelOf(chosen.get(id))
        const instead = parts?.[id] ? undefined : labelOf(right[id])
        return (
          <div key={id}>
            <dt lang={langOf(label)}>{label}</dt>
            {given === undefined ? (
              <dd className="answer__none">{unanswered}</dd>
            ) : (
              <dd lang={langOf(given)}>
                {given}
                <Part isRight={parts?.[id]} />
              </dd>
            )}
            {instead !== undefined && (
              <dd className="result__instead">
                <Icon name="hit" />
                <span>
                  <b>{text.right}</b> <span lang={langOf(instead)}>{instead}</span>
                </span>
              </dd>
            )}
          </div>
        )
      })}
    </dl>
  )
}

/** Which one was right, if it can be known. */
export function RightAnswer({ question, hasAnswer }: { question: Question; hasAnswer: boolean }) {
  const { language, marks: text } = useWords()
  // Without a key it cannot be known. In the ones of a table, each row says its own.
  if (!('answerKey' in question) || (question.type === 'matrix' && hasAnswer)) return null
  const right = rightText(question, language)
  if (!right) return null
  const options =
    question.type === 'choice' || question.type === 'choices'
      ? question.options.filter(({ id }) => question.answerKey?.right?.includes(id))
      : []
  const hasFormulas = options.some(({ format }) => format?.label?.some(({ math }) => math))
  return (
    <p className="result__key">
      <Icon name="hit" />
      <span>
        <b>{options.length > 1 ? text.rights : text.right}</b>{' '}
        {hasFormulas
          ? options.map(({ id, label, format }, index) => (
              <span key={id}>
                {index > 0 && ', '}
                <OnlyFormulas text={label} marks={format?.label} />
              </span>
            ))
          : right}
      </span>
    </p>
  )
}
