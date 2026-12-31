import type { QuestionResults } from '@kforms/api'
import { formatSize, type Question, type Summary } from '@kforms/core'
import type { ReactNode } from 'react'
import { filesOfQuestion } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { OnlyFormulas } from '../pages/answer-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { amount } from './amounts.ts'
import { Bars, manyOptions } from './bars.tsx'
import { Days, Levels, Numbers, Recommendation } from './columns.tsx'
import { Places } from './places.tsx'
import { Splits } from './splits.tsx'
import { Others, Texts } from './written.tsx'

const text = messages.results

export interface TallyProps {
  results: QuestionResults
  /** As it is in the form. Nothing if it is no longer there. */
  question: Question | undefined
  /** The identifier of its heading. */
  labelledBy: string
}

export interface ChartProps<Kind extends Summary['kind']> extends Pick<
  TallyProps,
  'question' | 'labelledBy'
> {
  summary: Extract<Summary, { kind: Kind }>
  /** How many people have answered the question. */
  answered: number
}

/** What has been answered to a question. Not a region: there would be too many, and two questions can have the same text. */
export function Tally(props: TallyProps) {
  const { results, question, labelledBy } = props
  const { label, answered, summary } = results
  const isWide =
    summary?.kind === 'rows' || (summary?.kind === 'options' && summary.options.length > manyOptions)
  return (
    <article className={isWide ? 'tally tally--wide' : 'tally'} aria-labelledby={labelledBy}>
      <div className="tally__head">
        <h4 className="tally__title" id={labelledBy}>
          <OnlyFormulas text={label} marks={question?.format?.label} />
        </h4>
        {answered > 0 && <p className="tally__count">{text.count(answered)}</p>}
      </div>
      {summary ? <All {...props} summary={summary} /> : <p className="tally__none">{text.nobody}</p>}
    </article>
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

/** What can be drawn. */
export type Drawn = Exclude<Summary, { kind: 'files' | 'texts' }>

export function Chart({ summary, ...own }: ChartProps<Drawn['kind']>): ReactNode {
  switch (summary.kind) {
    case 'options':
      return <Bars summary={summary} {...own} />
    case 'levels':
      return <Levels summary={summary} {...own} />
    case 'recommendation':
      return <Recommendation summary={summary} {...own} />
    case 'order':
      return <Places summary={summary} {...own} />
    case 'rows':
      return <Splits summary={summary} {...own} />
    case 'numbers':
      return <Numbers summary={summary} {...own} />
    case 'days':
      return <Days summary={summary} {...own} />
  }
}

function Files({
  summary: { files, size },
  results: { id, label },
}: Pick<ChartProps<'files'>, 'summary'> & Pick<TallyProps, 'results'>) {
  const { slug } = useManagedForm()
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
