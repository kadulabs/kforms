import { answerLines, checkAnswers, type Form, questionsOf } from '@kforms/core'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { titleOf } from './form-page.tsx'
import { toValues, type Written } from './written.ts'

const text = messages.review

/** All the answers, as they will be kept. */
export function ReviewStep({ form, written }: { form: Form; written: Written }) {
  const { answers } = checkAnswers(form, toValues(form, written))
  return (
    <>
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
          <dl>
            {questionsOf([page]).map((question) => {
              const answer = answers[question.id]
              return (
                <div key={question.id} className="answer">
                  <dt>{question.label}</dt>
                  {answer === undefined ? (
                    <dd className="answer__none">{text.unanswered}</dd>
                  ) : (
                    answerLines(question, answer).map((line) => <dd key={line}>{line}</dd>)
                  )}
                </div>
              )
            })}
          </dl>
        </section>
      ))}
      <div className="form-actions">
        <Link className="button" to={`?step=${form.pages.length}`}>
          <Icon name="left" />
          {messages.fill.back}
        </Link>
        <p className="form-actions__note">{text.cannotSend}</p>
      </div>
    </>
  )
}
