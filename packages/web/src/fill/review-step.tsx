import { checkAnswers, type Form } from '@kforms/core'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { AnswerList } from '../pages/answer-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { usePending } from './files.tsx'
import { titleOf } from './form-page.tsx'
import { SendButton, SendProblemText, type Sending, Waiting } from './send-button.tsx'
import { toValues, type Written } from './written.ts'

const text = messages.review

interface Props {
  /** With what is seen. */
  form: Form
  /** What was answered went to the end, without the last pages. */
  isShort: boolean
  /** Also with the files that are on their way. */
  written: Written
  sending: Sending
  onSend: () => void
}

/** All the answers, as they will be kept. */
export function ReviewStep({ form, isShort, written, sending, onSend }: Props) {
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
            <h3 className="block__title" id={`page-${page.id}`}>
              {titleOf(page)}
            </h3>
            <Link
              className="block__change"
              to={`?step=${index + 1}`}
              state={{ toReview: true }}
              aria-label={text.changeWhat(titleOf(page))}
            >
              {text.change}
            </Link>
          </div>
          <AnswerList page={page} answers={answers} pending={pending} />
        </section>
      ))}
      <SendProblemText {...sending} />
      <Waiting {...sending} />
      <div className="form-actions">
        <Link className="button" to={`?step=${form.pages.length}`}>
          <Icon name="left" />
          {messages.fill.back}
        </Link>
        <SendButton {...sending} />
      </div>
    </form>
  )
}
