import {
  type Answers,
  type Answer,
  answerLines,
  type Form,
  formatSize,
  type Mark,
  type Page,
  type Question,
  questionsOf,
  scaleOf,
  seenWith,
  type SentFile,
} from '@kforms/core'
import { endsText } from '../fill/ends.ts'
import { iconOf } from '../fill/files.tsx'
import { RichText } from '../fill/rich-text.tsx'
import { chosenIn, type Matrix } from '../fill/written.ts'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from './parts.tsx'

/** All the answers of a form, with a block for each page. What did not appear is not here either. */
export function AnswerPages({ form, answers, filesAt, level = 3 }: AnswerPagesProps) {
  const { fill: text } = useWords()
  const langOf = useLang()
  const Heading = `h${level}` as const
  return seenWith(form, answers).pages.map((page) => (
    <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
      <Heading className="block__title" id={`page-${page.id}`} lang={langOf(page.title)}>
        {page.title.trim() || text.questions}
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
  const { unanswered, language } = useWords()
  return (
    <dl>
      {questionsOf([page]).map((question) => {
        const answer = answers[question.id]
        return (
          <div key={question.id} className="answer">
            <dt>
              <OnlyFormulas text={question.label} marks={question.format?.label} />
            </dt>
            {answer === undefined ? (
              <dd className="answer__none">{unanswered}</dd>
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
                {answerLines(question, answer, language).map((line) => (
                  <dd key={line}>
                    <OnlyFormulas text={line} marks={optionThatSays(question, line)?.format?.label} />
                  </dd>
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

/** Here the text is as any other one, but a formula is not understood if it is not seen. */
export const OnlyFormulas = ({ text, marks }: { text: string; marks: Mark[] | undefined }) => (
  <RichText text={text} marks={marks?.flatMap(({ from, to, math }) => (math ? [{ from, to, math }] : []))} />
)

const optionThatSays = (question: Question, line: string) =>
  'options' in question && question.type !== 'matrix'
    ? question.options.find(({ label }) => label === line)
    : undefined

interface FileListProps extends Pick<AnswerPagesProps, 'pending'> {
  files: SentFile[]
  at: string | undefined
}

/** They are downloaded, and never opened here: nobody knows what they have inside. */
function FileList({ files, at, pending }: FileListProps) {
  const { download, fill, language, quoted } = useWords()
  return (
    <ul className="answer__files">
      {files.map(({ id, name, size }) => (
        <li key={id} className="answer__file">
          <Icon name={iconOf(name)} />
          <span className="answer__name">
            <span>{name}</span>{' '}
            <span className="answer__size">
              {pending?.has(id) ? fill.files.sendingName : formatSize(size, language)}
            </span>
          </span>
          {at && (
            <a href={`${at}/${id}`} download>
              <Icon name="download" />
              {download}
              <span className="visually-hidden"> {quoted(name)}</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Its rows, each one with its option. */
function RowList({ question, answer }: { question: Matrix; answer: Answer }) {
  const { unanswered } = useWords()
  const langOf = useLang()
  const chosen = new Map(Object.entries(chosenIn(question, answer)))
  return (
    <dl className="answer__rows">
      {question.rows.map(({ id, label }) => {
        const option = question.options.find((each) => each.id === chosen.get(id))
        return (
          <div key={id}>
            <dt lang={langOf(label)}>{label}</dt>
            {option ? (
              <dd lang={langOf(option.label)}>{option.label}</dd>
            ) : (
              <dd className="answer__none">{unanswered}</dd>
            )}
          </div>
        )
      })}
    </dl>
  )
}

/** What the number means, if its question says it. */
function Ends({ question }: { question: Question }) {
  const words = useWords()
  const scale = scaleOf(question)
  const ends = scale && endsText(scale, words)
  return ends && <dd className="answer__note">{ends}</dd>
}
