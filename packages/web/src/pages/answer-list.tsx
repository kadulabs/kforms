import { type Answers, answerLines, type Form, type Page, questionsOf } from '@kforms/core'
import { messages } from '../messages.ts'

/** All the answers of a form, with a block for each page. */
export const AnswerPages = ({ form, answers }: { form: Pick<Form, 'pages'>; answers: Answers }) =>
  form.pages.map((page) => (
    <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
      <h3 className="block__title" id={`page-${page.id}`}>
        {page.title.trim() || messages.fill.questions}
      </h3>
      <AnswerList page={page} answers={answers} />
    </section>
  ))

/** The questions of a page, each one with what was answered. */
export function AnswerList({ page, answers }: { page: Page; answers: Answers }) {
  return (
    <dl>
      {questionsOf([page]).map((question) => {
        const answer = answers[question.id]
        return (
          <div key={question.id} className="answer">
            <dt>{question.label}</dt>
            {answer === undefined ? (
              <dd className="answer__none">{messages.unanswered}</dd>
            ) : (
              answerLines(question, answer).map((line) => <dd key={line}>{line}</dd>)
            )}
          </div>
        )
      })}
    </dl>
  )
}
