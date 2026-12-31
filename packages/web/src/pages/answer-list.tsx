import {
  type Answers,
  type Answer,
  answerLines,
  type Form,
  type Page,
  type Question,
  questionsOf,
  scaleOf,
  seenWith,
} from '@kforms/core'
import { endsText } from '../fill/ends.ts'
import { chosenIn, type Matrix } from '../fill/written.ts'
import { messages } from '../messages.ts'

/** All the answers of a form, with a block for each page. What did not appear is not here either. */
export function AnswerPages({ form, answers, level = 3 }: AnswerPagesProps) {
  const Heading = `h${level}` as const
  return seenWith(form, answers).pages.map((page) => (
    <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
      <Heading className="block__title" id={`page-${page.id}`}>
        {page.title.trim() || messages.fill.questions}
      </Heading>
      <AnswerList page={page} answers={answers} />
    </section>
  ))
}

interface AnswerPagesProps {
  form: Form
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
            ) : question.type === 'matrix' ? (
              <dd>
                <RowList question={question} answer={answer} />
              </dd>
            ) : (
              <>
                {answerLines(question, answer).map((line) => (
                  <dd key={line}>{line}</dd>
                ))}
                <Ends question={question} />
              </>
            )}
          </div>
        )
      })}
    </dl>
  )
}

/** Its rows, each one with its option. */
function RowList({ question, answer }: { question: Matrix; answer: Answer }) {
  const chosen = new Map(Object.entries(chosenIn(question, answer)))
  return (
    <dl className="answer__rows">
      {question.rows.map(({ id, label }) => {
        const option = question.options.find((each) => each.id === chosen.get(id))
        return (
          <div key={id}>
            <dt>{label}</dt>
            {option ? <dd>{option.label}</dd> : <dd className="answer__none">{messages.unanswered}</dd>}
          </div>
        )
      })}
    </dl>
  )
}

/** What the number means, if its question says it. */
function Ends({ question }: { question: Question }) {
  const scale = scaleOf(question)
  const ends = scale && endsText(scale)
  return ends && <dd className="answer__note">{ends}</dd>
}
