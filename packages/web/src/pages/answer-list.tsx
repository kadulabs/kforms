import { type Answers, answerLines, type Form, type Page, questionsOf } from '@kforms/core'
import { messages } from '../messages.ts'

/** All the answers of a form, with a block for each page. */
export function AnswerPages({ form, answers, level = 3 }: AnswerPagesProps) {
  const Heading = `h${level}` as const
  return form.pages.map((page) => (
    <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
      <Heading className="block__title" id={`page-${page.id}`}>
        {page.title.trim() || messages.fill.questions}
      </Heading>
      <AnswerList page={page} answers={answers} />
    </section>
  ))
}

interface AnswerPagesProps {
  form: Pick<Form, 'pages'>
  answers: Answers
  /** Of its headings. */
  level?: 2 | 3
}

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
