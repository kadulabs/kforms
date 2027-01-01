import { checkAnswers, type Form } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useLang, useWords } from '../words/reading-in.tsx'
import { AnswerList } from '../pages/answer-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { usePending } from './files.tsx'
import { titleOf } from './form-page.tsx'
import { SendButton, SendProblemText, type Sending, Waiting } from './send-button.tsx'
import type { Going } from './steps.ts'
import { toValues, type Written } from './written.ts'

interface Props {
  /** With what is seen. */
  form: Form
  /** What was answered went to the end, without the last pages. */
  isShort: boolean
  /** Also with the files that are on their way. */
  written: Written
  /** What goes before the button. */
  beforeSending?: ReactNode
  sending: Sending
  onSend: () => void
}

/** All the answers, as they will be kept. */
export function ReviewStep({ form, isShort, written, beforeSending, sending, onSend }: Props) {
  const words = useWords()
  const { review: text } = words
  const langOf = useLang()
  const pending = usePending()
  const { answers } = checkAnswers(form, toValues(form, written))
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSend()
      }}
    >
      {isShort && (
        <p className="as-who">
          <Icon name="jump" />
          <span>
            <strong>{text.short}</strong> {text.shortDetail}
          </span>
        </p>
      )}
      {form.pages.map((page, index) => (
        <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
          <div className="block__bar">
            <h3 className="block__title" id={`page-${page.id}`} lang={langOf(page.title)}>
              {titleOf(page, words)}
            </h3>
            <Link
              className="block__change"
              to={`?step=${index + 1}`}
              state={{ toReview: true } satisfies Going}
              aria-label={text.changeWhat(titleOf(page, words))}
            >
              {text.change}
            </Link>
          </div>
          <AnswerList page={page} answers={answers} pending={pending} />
        </section>
      ))}
      {beforeSending}
      <SendProblemText {...sending} />
      <Waiting {...sending} />
      <div className="form-actions">
        <Link className="button" to={`?step=${form.pages.length}`}>
          <Icon name="left" />
          {words.fill.back}
        </Link>
        <SendButton {...sending} />
      </div>
    </form>
  )
}
