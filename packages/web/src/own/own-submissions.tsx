/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { OwnSubmission, OwnSubmissionList } from '@kforms/api'
import { Link, useLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage, useInstitution } from '../pages/parts.tsx'
import { shortDate } from '../when.ts'

const text = messages.own

/** What somebody has sent with its account. */
export function OwnSubmissions() {
  const institution = useInstitution()
  const { submissions } = useLoaderData<OwnSubmissionList>()
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {text.title}
          {submissions.length > 0 && (
            <span className="toolbar__count"> {submissions.length.toLocaleString('es-ES')}</span>
          )}
        </h1>
      </div>
      <div className="block">
        {submissions.length > 0 ? (
          <Submissions submissions={submissions} />
        ) : (
          <EmptyMessage icon="list" {...text.empty} />
        )}
      </div>
      {submissions.length > 0 && <p className="list-note">{text.note}</p>}
    </main>
  )
}

const Submissions = ({ submissions }: OwnSubmissionList) => (
  <table className="forms forms--sent" role="table" aria-label={text.title}>
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader">{text.columns.form}</th>
        <th role="columnheader">{text.columns.number}</th>
        <th role="columnheader">{text.columns.when}</th>
        <th role="columnheader">
          <span className="visually-hidden">{text.columns.actions}</span>
        </th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      {submissions.map((each) => (
        <Row key={each.number} {...each} />
      ))}
    </tbody>
  </table>
)

const Row = ({ title, number, submittedAt }: OwnSubmission) => (
  <tr role="row">
    <th role="rowheader">{title}</th>
    <td role="cell" className="forms__number">
      {number}
    </td>
    <td role="cell" className="forms__last">
      <span className="forms__unit">{text.sent}</span>
      <time dateTime={submittedAt}>{shortDate(new Date(submittedAt))}</time>
    </td>
    <td role="cell" className="forms__actions">
      <Link className="forms__main" to={number} aria-label={text.seeWhat(title, number)}>
        {text.see}
      </Link>
    </td>
  </tr>
)
