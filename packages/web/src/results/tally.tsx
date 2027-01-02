import { type QuestionResults, seesSubmissions } from '@kaduforms/api'
import { formatSize, placesIn, type Question, type SaidAnswers, type Summary } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { filesOfQuestion } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { addressOfQuestion } from '../manage/question-queue.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Bars } from './bars.tsx'
import { Chart, TallyBox } from './chart.tsx'
import { ComparedAnswers } from './compared.tsx'
import { isFiltering, useFilter } from './filter.ts'
import { PickIn } from './picking.tsx'
import { useReader } from './reader.tsx'
import { RightNote } from './right.tsx'
import { Others, Texts } from './written.tsx'

const text = messages.results

export interface TallyProps {
  results: QuestionResults
  /** As it is in the form. Nothing if it is no longer there. */
  question: Question | undefined
  /** The identifier of its heading. */
  labelledBy: string
  /** It counts for the score of a questionnaire. */
  isScored?: boolean
}

/** What has been answered to a question, for who can see the submissions. */
export function Tally(props: TallyProps) {
  const { results, question, labelledBy } = props
  const { label, answered, summary, compared, said } = results
  const { text: words } = useReader()
  return (
    <TallyBox
      label={label}
      question={question}
      level={4}
      count={summary && answered > 0 && question?.type !== 'consent' ? words.count(answered) : undefined}
      summary={said ? undefined : summary}
      {...(compared && { isWide: true })}
      labelledBy={labelledBy}
    >
      {summary ? (
        <All {...props} summary={summary} />
      ) : (
        <p className="tally__none">{answered > 0 ? text.almostNobody : text.nobody}</p>
      )}
    </TallyBox>
  )
}

/** Its chart, and what people have written or attached. */
function All({ summary, ...props }: TallyProps & { summary: Summary }): ReactNode {
  const { question, labelledBy, results, isScored } = props
  if (results.compared)
    return (
      <>
        {isScored && <RightNote question={question} />}
        <ComparedAnswers compared={results.compared} question={question} labelledBy={labelledBy} />
        {summary.kind === 'options' && <Others results={results} />}
      </>
    )
  if (results.said && isScored) return <SaidByAll {...props} said={results.said} />
  if (summary.kind === 'files') return <Files summary={summary} results={results} />
  if (summary.kind === 'texts') return <Texts {...props} />
  if (question?.type === 'consent') return <p>{text.accepted(results.answered)}</p>
  return (
    <>
      {isScored && <RightNote question={question} />}
      <PickIn question={question}>
        <Chart
          summary={summary}
          question={question}
          labelledBy={labelledBy}
          answered={results.answered}
          showsRight={isScored}
          notes={notesOfPlaces(results, question)}
        />
      </PickIn>
      {summary.kind === 'options' && <Others results={results} />}
    </>
  )
}

/** How many places are left in each option that has a limit. */
function notesOfPlaces({ left }: QuestionResults, question: Question | undefined) {
  if (!left || !question) return undefined
  const places = placesIn([question])[question.id] ?? {}
  return Object.fromEntries(
    Object.entries(left).flatMap(([option, free]) =>
      places[option] === undefined ? [] : [[option, text.left(free, places[option])]],
    ),
  )
}

/** What people have answered to a question that is corrected by itself, although it does not have options. */
function SaidByAll({ said, question, results, labelledBy }: TallyProps & { said: SaidAnswers }) {
  const { slug } = useManagedForm()
  const { options, others } = said
  return (
    <>
      <RightNote question={question} />
      <Bars
        summary={{ kind: 'options', isSeveral: false, options }}
        right={options.filter(({ isRight }) => isRight).map(({ id }) => id)}
        question={question}
        answered={results.answered}
        labelledBy={labelledBy}
      />
      {others > 0 && (
        <Link className="tally__more" to={addressOfQuestion(slug, results.id)}>
          {text.others(others)}
          <span className="visually-hidden">{text.answersTo(results.label)}</span>
        </Link>
      )}
    </>
  )
}

interface FilesProps extends Pick<TallyProps, 'results'> {
  summary: Extract<Summary, { kind: 'files' }>
}

function Files({ summary: { files, size }, results: { id, label } }: FilesProps) {
  const { slug, role } = useManagedForm()
  const { amount } = useReader()
  const { filter } = useFilter()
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
      {/* All the ones of the question: it would not be what is being looked at. */}
      {!isFiltering(filter) && seesSubmissions(role) && (
        <a className="button" href={filesOfQuestion(slug, id)} download>
          <Icon name="download" />
          {text.download(files)}
          <span className="visually-hidden">{text.of(label)}</span>
        </a>
      )}
    </div>
  )
}
