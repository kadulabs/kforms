import type { QuestionResults } from '@kforms/api'
import { formatSize, type Question, type Summary } from '@kforms/core'
import type { ReactNode } from 'react'
import { filesOfQuestion } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Chart, TallyBox } from './chart.tsx'
import { useReader } from './reader.tsx'
import { Others, Texts } from './written.tsx'

const text = messages.results

export interface TallyProps {
  results: QuestionResults
  /** As it is in the form. Nothing if it is no longer there. */
  question: Question | undefined
  /** The identifier of its heading. */
  labelledBy: string
}

/** What has been answered to a question, for who can see the submissions. */
export function Tally(props: TallyProps) {
  const { results, question, labelledBy } = props
  const { label, answered, summary } = results
  const { text: words } = useReader()
  return (
    <TallyBox
      label={label}
      question={question}
      level={4}
      count={answered > 0 ? words.count(answered) : undefined}
      summary={summary}
      labelledBy={labelledBy}
    >
      {summary ? <All {...props} summary={summary} /> : <p className="tally__none">{text.nobody}</p>}
    </TallyBox>
  )
}

/** Its chart, and what people have written or attached. */
function All({ summary, ...props }: TallyProps & { summary: Summary }): ReactNode {
  const { question, labelledBy, results } = props
  if (summary.kind === 'files') return <Files summary={summary} results={results} />
  if (summary.kind === 'texts') return <Texts {...props} />
  return (
    <>
      <Chart summary={summary} question={question} labelledBy={labelledBy} answered={results.answered} />
      {summary.kind === 'options' && <Others results={results} />}
    </>
  )
}

interface FilesProps extends Pick<TallyProps, 'results'> {
  summary: Extract<Summary, { kind: 'files' }>
}

function Files({ summary: { files, size }, results: { id, label } }: FilesProps) {
  const { slug } = useManagedForm()
  const { amount } = useReader()
  return (
    <div className="tally__files">
      <dl className="figures">
        <div>
          <dt>{text.files(files)}</dt>
          <dd>{amount(files)}</dd>
        </div>
        <div>
          <dt>{text.size(files)}</dt>
          <dd>{formatSize(size)}</dd>
        </div>
      </dl>
      <a className="button" href={filesOfQuestion(slug, id)} download>
        <Icon name="download" />
        {text.download(files)}
        <span className="visually-hidden">{text.of(label)}</span>
      </a>
    </div>
  )
}
