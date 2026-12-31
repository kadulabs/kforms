/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { ManagedForm, ManagedFormList } from '@kforms/api'
import { Link, useLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { usePerson } from './layout.tsx'
import { shortDate } from './when.ts'

const text = messages.myForms

/** The forms that somebody has created or can see. */
export function MyForms() {
  const institution = useInstitution()
  const { forms } = useLoaderData<ManagedFormList>()
  return (
    <main className="page page--list">
      <title>{`${messages.manage.myForms} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {messages.manage.myForms}
          {forms.length > 0 && <span className="toolbar__count"> {forms.length}</span>}
        </h1>
      </div>
      <div className="block">{forms.length > 0 ? <Forms forms={forms} /> : <NoForms />}</div>
    </main>
  )
}

function Forms({ forms }: { forms: ManagedForm[] }) {
  const { columns } = text
  return (
    <table className="forms" role="table" aria-label={messages.manage.myForms}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">{columns.title}</th>
          <th role="columnheader">{columns.address}</th>
          <th role="columnheader" className="forms__count">
            {columns.submissions}
          </th>
          <th role="columnheader">{columns.last}</th>
          <th role="columnheader">{columns.owner}</th>
          <th role="columnheader">
            <span className="visually-hidden">{columns.actions}</span>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {forms.map(({ slug, title, submissions, lastSubmissionAt, isOwn, owner }) => (
          <tr role="row" key={slug}>
            <th role="rowheader">{title}</th>
            <td role="cell" className="forms__address">
              /{slug}
            </td>
            <td role="cell" className="forms__count">
              {submissions.toLocaleString('es-ES')}
              <span className="forms__unit">{text.submissions(submissions)}</span>
            </td>
            <td role="cell" className="forms__last">
              {lastSubmissionAt && (
                <>
                  <span className="forms__unit">{text.last}</span>
                  <time dateTime={lastSubmissionAt}>{shortDate(new Date(lastSubmissionAt))}</time>
                </>
              )}
            </td>
            <td role="cell" className="forms__owner">
              {isOwn ? text.own : text.of(owner)}
            </td>
            <td role="cell" className="forms__actions">
              <Link className="forms__main" to={`/${slug}`} aria-label={text.openWhat(title)}>
                {text.open}
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function NoForms() {
  const { mayCreateForms } = usePerson()
  const { title, creator, viewer } = text.empty
  return (
    <div className="empty">
      <div className="message">
        <span className="empty__icon">
          <Icon name="list" />
        </span>
        <h2 className="message__title">{title}</h2>
        <p className="message__text">{mayCreateForms ? creator : viewer}</p>
      </div>
    </div>
  )
}
