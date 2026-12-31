import {
  type Answers,
  type Answer,
  answerLines,
  type Form,
  formatSize,
  type Page,
  type Question,
  questionsOf,
  scaleOf,
  seenWith,
  type SentFile,
} from '@kforms/core'
import { endsText } from '../fill/ends.ts'
import { iconOf } from '../fill/files.tsx'
import { chosenIn, type Matrix } from '../fill/written.ts'
import { messages } from '../messages.ts'
import { Icon } from './parts.tsx'

/** All the answers of a form, with a block for each page. What did not appear is not here either. */
export function AnswerPages({ form, answers, filesAt, level = 3 }: AnswerPagesProps) {
  const Heading = `h${level}` as const
  return seenWith(form, answers).pages.map((page) => (
    <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
      <Heading className="block__title" id={`page-${page.id}`}>
        {page.title.trim() || messages.fill.questions}
      </Heading>
      <AnswerList page={page} answers={answers} filesAt={filesAt} />
    </section>
  ))
}

interface AnswerPagesProps {
  form: Form
  answers: Answers
  /** Where its files are, if they can be downloaded. */
  filesAt?: string | undefined
  /** The ones that are still on their way. */
  pending?: ReadonlySet<string> | undefined
  /** Of its headings. */
  level?: 2 | 3
}

interface AnswerListProps extends Pick<AnswerPagesProps, 'answers' | 'filesAt' | 'pending'> {
  page: Page
}

/** The questions of a page, each one with what was answered. */
export function AnswerList({ page, answers, filesAt, pending }: AnswerListProps) {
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
            ) : question.type === 'file' ? (
              <dd>
                <FileList files={answer as SentFile[]} at={filesAt} pending={pending} />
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

interface FileListProps extends Pick<AnswerPagesProps, 'pending'> {
  files: SentFile[]
  at: string | undefined
}

/** They are downloaded, and never opened here: nobody knows what they have inside. */
const FileList = ({ files, at, pending }: FileListProps) => (
  <ul className="answer__files">
    {files.map(({ id, name, size }) => (
      <li key={id} className="answer__file">
        <Icon name={iconOf(name)} />
        <span className="answer__name">
          <span>{name}</span>{' '}
          <span className="answer__size">
            {pending?.has(id) ? messages.fill.files.sendingName : formatSize(size)}
          </span>
        </span>
        {at && (
          <a href={`${at}/${id}`} download>
            <Icon name="download" />
            {messages.download}
            <span className="visually-hidden"> «{name}»</span>
          </a>
        )}
      </li>
    ))}
  </ul>
)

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
