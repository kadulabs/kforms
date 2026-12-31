/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { ReportedForm, ReportedFormList, ReviewStatus } from '@kaduforms/api'
import {
  isRouteErrorResponse,
  Link,
  useLoaderData,
  useNavigate,
  useRouteError,
  useSearchParams,
} from 'react-router'
import { FormState } from '../manage/form-state.tsx'
import { usePerson } from '../manage/layout.tsx'
import { NoticeLine, useNotice } from '../manage/notice-line.tsx'
import { ManageProblem } from '../manage/problem.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, MessagePage, useInstitution } from '../pages/parts.tsx'
import { shortDate } from '../when.ts'

const text = messages.reports

/** What the address says for each part of the list. Without it, the ones that are waiting. */
const statuses: ReviewStatus[] = ['pending', 'suspended', 'closed', 'fine']
export const reportsAddress = (status: ReviewStatus) =>
  status === 'pending' ? '/reports' : `/reports?show=${status}`

/** The forms that somebody has told about, for who runs the installation. */
export function ReportsPage() {
  const institution = useInstitution()
  const { forms } = useLoaderData<ReportedFormList>()
  const [notice, setNotice] = useNotice()
  const asked = useSearchParams()[0].get('show')
  const shown = statuses.find((status) => status === asked) ?? 'pending'
  const found = forms.filter(({ status }) => status === shown)
  const parts = statuses.map((status) => ({
    status,
    name: text.statuses[status],
    total: forms.filter((form) => form.status === status).length,
  }))
  const navigate = useNavigate()
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">{text.title}</h1>
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      <div className="shelves">
        <nav className="shelf" aria-label={text.which}>
          <ul className="outline">
            {parts.map(({ status, name, total }) => (
              <li key={status}>
                <Link
                  className="outline__item"
                  to={reportsAddress(status)}
                  aria-current={status === shown ? 'true' : undefined}
                >
                  <span className="outline__name">{name}</span>
                  <span className="outline__count">
                    {total.toLocaleString('es-ES')}
                    <span className="visually-hidden">{messages.myForms.kinds.forms(total)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="shelf__forms">
          <div className="shelf__pick">
            <select
              className="input"
              aria-label={text.which}
              value={shown}
              onChange={({ target }) => void navigate(reportsAddress(target.value as ReviewStatus))}
            >
              {parts.map(({ status, name, total }) => (
                <option key={status} value={status}>
                  {`${name} (${total.toLocaleString('es-ES')})`}
                </option>
              ))}
            </select>
          </div>
          <div className="block">
            {found.length > 0 ? (
              <ReportsTable name={text.statuses[shown]} forms={found} />
            ) : (
              <EmptyMessage icon="flag" {...text.none[shown]} />
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

const ReportsTable = ({ name, forms }: { name: string; forms: ReportedForm[] }) => (
  <table className="forms forms--reports" role="table" aria-label={name}>
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader">{text.columns.title}</th>
        <th role="columnheader">{text.columns.state}</th>
        <th role="columnheader">{text.columns.reason}</th>
        <th role="columnheader" className="forms__count">
          {text.columns.reports}
        </th>
        <th role="columnheader">{text.columns.last}</th>
        <th role="columnheader">{text.columns.owner}</th>
        <th role="columnheader">
          <span className="visually-hidden">{text.columns.actions}</span>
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

const Row = ({ form }: { form: ReportedForm }) => (
  <tr role="row">
    <th role="rowheader">{form.title}</th>
    <td role="cell">
      <FormState state={form.state} />
    </td>
    <td role="cell" className="forms__why">
      {messages.report.reasons[form.reason]}
    </td>
    <td role="cell" className="forms__count">
      {form.reports.toLocaleString('es-ES')}
      <span className="forms__unit">{text.reports(form.reports)}</span>
    </td>
    <td role="cell" className="forms__last">
      <span className="forms__unit">{messages.myForms.last}</span>
      <time dateTime={form.lastToldAt}>{shortDate(new Date(form.lastToldAt))}</time>
    </td>
    <td role="cell" className="forms__owner">
      <span className="forms__unit">{messages.myForms.of}</span>
      {form.owner}
    </td>
    <td role="cell" className="forms__actions">
      <Link className="forms__main" to={`/reports/${form.slug}`}>
        {text.review}
        <span className="visually-hidden"> «{form.title}»</span>
      </Link>
    </td>
  </tr>
)

/** Who does not run the installation has nothing to do here. And a form can have been removed since then. */
export function ReportsProblem() {
  const error = useRouteError()
  const { email } = usePerson()
  const status = isRouteErrorResponse(error) ? error.status : undefined
  if (status === 403)
    return (
      <MessagePage title={messages.managedForm.notShared.title} detail={text.notYours(email)}>
        <Link className="button button--primary" to="/">
          {messages.notFound.goHome}
        </Link>
      </MessagePage>
    )
  if (status !== 404) return <ManageProblem />
  return (
    <MessagePage title={text.gone.title} detail={text.gone.detail}>
      <Link className="button button--primary" to="/reports">
        {text.gone.goBack}
      </Link>
    </MessagePage>
  )
}
