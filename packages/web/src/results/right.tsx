import { type Question, rightText } from '@kaduforms/core'
import { Icon } from '../pages/parts.tsx'
import { useReader } from './reader.tsx'

// Which one is right, in the charts of a questionnaire. Who does not know it receives the questions without it.

/** Beside the name of an option. In a scale, `is` is the one of each row. */
export function RightOne({ is }: { is?: string | undefined }) {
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

interface NoteProps {
  question: Question | undefined
  /** What has been written is not seen with it, so nothing there says which one is right. */
  isAlone?: boolean
}

/** What is said under the title, if it is not one of what is seen. */
export function RightNote({ question, isAlone = false }: NoteProps) {
  const { text } = useReader()
  const say = ((): ((right: string) => string) | undefined => {
    if (question?.type === 'ranking') return text.quiz.order
    if (question?.type === 'number' && question.answerKey?.margin) return text.quiz.range
    // Its chart has whole weeks, or months.
    if (question?.type === 'date') return text.quiz.rightIs
    return isAlone && (question?.type === 'number' || question?.type === 'text')
      ? text.quiz.rightIs
      : undefined
  })()
  const right = say && rightText(question!, text.language)
  if (!right) return null
  return (
    <p className="tally__note">
      {isAlone && <Icon name="hit" />}
      {say(right)}
    </p>
  )
}
