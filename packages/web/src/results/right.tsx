import { type Question, rightText } from '@kforms/core'
import { Icon } from '../pages/parts.tsx'
import { useReader } from './reader.tsx'

// Which one is right, in the charts of a questionnaire. Who does not know it receives the questions without it.

/** Beside the name of an option. In a scale, `is` is the one of each row. */
export function RightOne({ is }: { is?: string }) {
  const { text } = useReader()
  return (
    <>
      {/* A wide one, that is not seen if it goes to the next line. */ '\u2002'}
      <span className="right-one">
        <Icon name="hit" />
        {is === undefined ? text.quiz.right : text.quiz.rightIs(is)}
      </span>
    </>
  )
}

/** The identifiers of the options that are right. */
export const rightOptions = (question: Question | undefined): string[] =>
  question?.type === 'choice' || question?.type === 'choices' || question?.type === 'yes-no'
    ? (question.answerKey?.right ?? [])
    : []

/** What is right in a row of a scale. */
export function rightInRow(question: Question | undefined, row: string): string | undefined {
  if (question?.type !== 'matrix') return undefined
  const right = question.answerKey?.right ?? {}
  return Object.hasOwn(right, row) ? question.options.find(({ id }) => id === right[row])?.label : undefined
}

/** What is said under the title, if it is not one of what is seen. */
export function RightNote({ question }: { question: Question | undefined }) {
  const { text } = useReader()
  if (question?.type !== 'ranking' && !(question?.type === 'number' && question.answerKey?.margin))
    return null
  const right = rightText(question, text.language)
  if (!right) return null
  return (
    <p className="tally__note">{(question.type === 'ranking' ? text.quiz.order : text.quiz.range)(right)}</p>
  )
}
