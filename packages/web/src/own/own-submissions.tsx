/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { OwnSubmission, OwnSubmissionList } from '@kaduforms/api'
import { Link, useLoaderData } from 'react-router'
import { Languages } from '../fill/languages.tsx'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { StateName } from '../pages/request-state.tsx'
import { AskedDoubts } from './doubts.tsx'
import { DownloadOwn } from './download-own.tsx'
import { Missing } from './missing.tsx'
import { isPast, shortDate, shortDeadline } from '../when.ts'
import { useReadingIn, useWords } from '../words/reading-in.tsx'

/** What somebody has sent with its account. */
export function OwnSubmissions() {
  const institution = useInstitution()
  const { submissions, filesSize, missing, doubts } = useLoaderData<OwnSubmissionList>()
  const { words, ofPage } = useReadingIn()
  const text = words.own
  // While its form can be answered, somebody can be waiting for it to go on.
  const isWaitedFor = doubts?.some(({ slug }) => slug)
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {text.title}
          {submissions.length > 0 && (
            <span className="toolbar__count"> {submissions.length.toLocaleString(ofPage)}</span>
          )}
        </h1>
        {submissions.length > 0 && <DownloadOwn filesSize={filesSize} />}
        <Languages />
      </div>
      {missing && <Missing forms={missing} />}
      {doubts && isWaitedFor && <AskedDoubts doubts={doubts} />}
      <div className="block">
        {submissions.length > 0 ? (
          <Submissions submissions={submissions} />
        ) : (
          <EmptyMessage icon="list" {...text.empty} />
        )}
      </div>
      {submissions.length > 0 && <p className="list-note">{text.note}</p>}
      {doubts && !isWaitedFor && <AskedDoubts doubts={doubts} />}
    </main>
  )
}

function Submissions({ submissions }: Pick<OwnSubmissionList, 'submissions'>) {
  const { own: text } = useWords()
  // If nothing can ever be changed, to say it in every line helps nobody.
  const hasChanges = submissions.some(
    ({ changes, scoreState, state, isReceived }) => changes !== 'never' || scoreState || state || isReceived,
  )
  const hasReceived = submissions.some(({ isReceived }) => isReceived)
  return (
    <table
      className={`forms forms--sent${hasChanges ? ' forms--changes' : ''}`}
      role="table"
      aria-label={text.title}
    >
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">{text.columns.form}</th>
          <th role="columnheader">{text.columns.number}</th>
          <th role="columnheader">{hasReceived ? text.columns.date : text.columns.when}</th>
          {hasChanges && <th role="columnheader">{text.columns.state}</th>}
          <th role="columnheader">
            <span className="visually-hidden">{text.columns.actions}</span>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {submissions.map((each) => (
          <Row key={each.number} submission={each} hasChanges={hasChanges} />
        ))}
      </tbody>
    </table>
  )
}

interface RowProps {
  submission: OwnSubmission
  hasChanges: boolean
}

function Row({
  submission: { title, language, number, submittedAt, isReceived, changes, closesAt, scoreState, state },
  hasChanges,
}: RowProps) {
  const { words, ofPage } = useReadingIn()
  const text = words.own
  const isToCorrect = state?.until !== undefined && !isPast(state.until)
  return (
    <tr role="row">
      <th role="rowheader" lang={language === ofPage ? undefined : language}>
        {title}
      </th>
      <td role="cell" className="forms__number">
        {number}
      </td>
      <td role="cell" className="forms__last">
        <span className="forms__unit">{isReceived ? text.receivedOn : text.sent}</span>
        <time dateTime={submittedAt}>{shortDate(new Date(submittedAt), words)}</time>
      </td>
      {hasChanges && (
        <td role="cell" className="forms__change">
          {state ? (
            <>
              <StateName state={state} />
              {isToCorrect && ` ${shortDeadline(new Date(state.until!), words)}`}
            </>
          ) : isReceived && !scoreState ? (
            <span className="forms__received">{text.received}</span>
          ) : changes === 'open' && closesAt ? (
            text.changes.until(shortDeadline(new Date(closesAt), words))
          ) : changes === 'open' || !scoreState ? (
            text.changes[changes]
          ) : scoreState === 'ready' ? (
            <span className="state state--open">
              <Icon name="hit" />
              {text.score.ready}
            </span>
          ) : (
            text.score[scoreState]
          )}
        </td>
      )}
      <td role="cell" className="forms__actions">
        <Link className="forms__main" to={number} aria-label={text.seeWhat(title, number)}>
          {text.see}
        </Link>
        {isToCorrect && (
          <Link
            className="forms__to-do"
            to={`${number}/change`}
            aria-label={text.request.correctWhat(title, number)}
          >
            {text.request.correct}
          </Link>
        )}
        {changes === 'open' && (
          <Link to={`${number}/change`} aria-label={text.changeWhat(title, number)}>
            {text.change}
          </Link>
        )}
      </td>
    </tr>
  )
}
