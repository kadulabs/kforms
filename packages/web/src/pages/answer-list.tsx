import { type Answers, answerLines, type Page, questionsOf } from '@kforms/core'
import { messages } from '../messages.ts'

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
