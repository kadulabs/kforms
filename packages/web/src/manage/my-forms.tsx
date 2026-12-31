/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { ManagedForm, ManagedFormList } from '@kforms/api'
import { Link, useLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { shortDate } from '../when.ts'
import { FormState } from './form-state.tsx'
import { usePerson } from './layout.tsx'
import { NoticeLine, useNotice } from './notice-line.tsx'

const text = messages.myForms

/** The forms that somebody has created or can see. */
export function MyForms() {
  const institution = useInstitution()
  const { forms, trashed } = useLoaderData<ManagedFormList>()
  const [notice, setNotice] = useNotice()
  const { mayCreateForms } = usePerson()
  return (
    <main className="page page--list">
      <title>{`${messages.manage.myForms} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {messages.manage.myForms}
          {forms.length > 0 && <span className="toolbar__count"> {forms.length}</span>}
        </h1>
        {trashed > 0 && (
          <Link className="toolbar__link" to="/manage/trash">
            <Icon name="remove" />
            {messages.trash.title} <span className="toolbar__count">{trashed}</span>
          </Link>
        )}
        {mayCreateForms && forms.length > 0 && <CreateForm />}
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      <div className="block">{forms.length > 0 ? <Forms forms={forms} /> : <NoForms />}</div>
    </main>
  )
}

const CreateForm = () => (
  <Link className="button button--primary" to="/manage/new">
    <Icon name="plus" />
    {text.create}
  </Link>
)

function Forms({ forms }: { forms: ManagedForm[] }) {
  const { columns } = text
  return (
    <table className="forms" role="table" aria-label={messages.manage.myForms}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">{columns.title}</th>
          <th role="columnheader">{columns.address}</th>
          <th role="columnheader">{columns.state}</th>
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
        {forms.map((form) => (
          <Row key={form.slug} form={form} />
        ))}
      </tbody>
    </table>
  )
}

function Row({ form }: { form: ManagedForm }) {
  const { slug, state, submissions, lastSubmissionAt, isOwn, owner } = form
  const title = form.title.trim() || text.untitled
  const isDraft = state === 'draft'
  return (
    <tr role="row">
      <th role="rowheader" className={form.title.trim() ? undefined : 'untitled'}>
        {title}
      </th>
      <td role="cell" className="forms__address">
        /{slug}
      </td>
      <td role="cell">
        <FormState state={state} />
      </td>
      <td role="cell" className="forms__count">
        {!isDraft && (
          <>
            {submissions.toLocaleString('es-ES')}
            <span className="forms__unit">{text.submissions(submissions)}</span>
          </>
        )}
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
        {!isDraft && (
          <>
            <Link className="forms__main" to={slug} aria-label={text.submissionsOf(title)}>
              {text.seeSubmissions}
            </Link>
            {state === 'open' && (
              <Link to={`/${slug}`} aria-label={text.openWhat(title)}>
                {text.open}
              </Link>
            )}
          </>
        )}
        {isOwn && (
          <Link
            className={isDraft ? 'forms__main' : undefined}
            to={`${slug}/edit`}
            aria-label={text.editWhat(title)}
          >
            {text.edit}
          </Link>
        )}
      </td>
    </tr>
  )
}

function NoForms() {
  const { mayCreateForms } = usePerson()
  const { title, creator, viewer } = text.empty
  return (
    <EmptyMessage icon="list" title={title} detail={mayCreateForms ? creator : viewer}>
      {mayCreateForms && <CreateForm />}
    </EmptyMessage>
  )
}
