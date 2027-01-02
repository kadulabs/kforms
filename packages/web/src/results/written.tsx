import type { WrittenAnswers } from '@kaduforms/api'
import { Link } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { dayAndMonth } from '../when.ts'
import { useFilter, writeFilter } from './filter.ts'
import type { TallyProps } from './tally.tsx'

const text = messages.results

type Written = WrittenAnswers['answers'][number]

interface QuotesProps {
  answers: Written[]
  /** Each one, with the way to the submission in which it is. */
  hasNumbers?: boolean
  labelledBy: string
}

/** What people have written, as they wrote it. */
export function Quotes({ answers, hasNumbers = false, labelledBy }: QuotesProps) {
  const { slug } = useManagedForm()
  return (
    <ol className={hasNumbers ? 'quotes quotes--all' : 'quotes'} aria-labelledby={labelledBy}>
      {answers.map(({ number, submittedAt, text: written }) => (
        <li key={number}>
          <span className="quotes__text">{written}</span>
          {hasNumbers && (
            <Link to={`/manage/${slug}/submissions/${number}`} aria-label={messages.submission.title(number)}>
              {number}
            </Link>
          )}
          <time dateTime={submittedAt}>{dayAndMonth(new Date(submittedAt))}</time>
        </li>
      ))}
    </ol>
  )
}

interface MoreProps extends Pick<TallyProps, 'results'> {
  children: string
  /** What is only listened to, that says of what they are. */
  heard: string
}

function More({ results, children, heard }: MoreProps) {
  const { slug } = useManagedForm()
  const { filter } = useFilter()
  return (
    <Link
      className="tally__more"
      to={`/manage/${slug}/results/${encodeURIComponent(results.id)}${writeFilter(filter)}`}
    >
      {children}
      <span className="visually-hidden">{heard}</span>
    </Link>
  )
}

/** The last ones, and the way to all of them. */
export function Texts({ results, labelledBy }: TallyProps) {
  const { label, written } = results
  if (!written) return <p className="tally__none">{text.unread}</p>
  const { total, latest } = written
  return (
    <>
      <Quotes answers={latest} labelledBy={labelledBy} />
      {total > latest.length && (
        <More results={results} heard={text.answersTo(label)}>
          {text.seeAll(total)}
        </More>
      )}
    </>
  )
}

/** What was written in «Otro», under the options. */
export function Others({ results }: Pick<TallyProps, 'results'>) {
  if (!results.written) return null
  const { total, latest } = results.written
  return (
    <div className="others">
      <p className="visually-hidden">{text.written.heard}</p>
      <span aria-hidden="true">{text.written.other} </span>
      <ul>
        {latest.map(({ number, text: written }) => (
          <li key={number}>{written}</li>
        ))}
      </ul>
      {total > latest.length && (
        <More results={results} heard={text.written.heardAll}>
          {text.seeAllTexts(total)}
        </More>
      )}
    </div>
  )
}

/** The way back to the summary, from one of its questions. */
export function BackToSummary() {
  const { slug } = useManagedForm()
  const { filter } = useFilter()
  return (
    <Link className="back" to={`/manage/${slug}/results${writeFilter(filter)}`}>
      <Icon name="back" />
      {text.back}
    </Link>
  )
}
