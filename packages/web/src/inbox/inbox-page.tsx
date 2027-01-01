/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { Inbox, RequestToReview } from '@kaduforms/api'
import { Link, useLoaderData, useNavigate } from 'react-router'
import { Pager } from '../manage/pager.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, useInstitution } from '../pages/parts.tsx'
import { StateName } from '../pages/request-state.tsx'
import { daysSince, shortDate } from '../when.ts'

const text = messages.inbox

/** All of them, or only the ones of a form. */
export function inboxAddress(form?: string, page = 1): string {
  const query = new URLSearchParams({ ...(form && { form }), ...(page > 1 && { page: `${page}` }) })
  return `/to-review${query.size > 0 ? `?${query}` : ''}`
}
const sumOf = (totals: number[]) => totals.reduce((sum, total) => sum + total, 0)

/** The requests that wait for who has signed in, of all its forms, from the one that has waited the most. */
export function InboxPage() {
  const institution = useInstitution()
  const { forms, form, requests, page, pageSize } = useLoaderData<Inbox>()
  const navigate = useNavigate()
  const all = sumOf(forms.map(({ toReview }) => toReview))
  const shown = form === undefined ? forms : forms.filter(({ slug }) => slug === form)
  const total = sumOf(shown.map(({ toReview }) => toReview))
  const waiting = sumOf(shown.map((each) => each.waiting))
  const name = form === undefined ? text.title : shown[0]!.title
  const entries = [
    { slug: undefined, name: text.all, total: all },
    ...forms.map(({ slug, title, toReview }) => ({ slug, name: title, total: toReview })),
  ]
  const hasShelf = forms.length > 1
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {text.title}
          {all > 0 && <span className="toolbar__count"> {all.toLocaleString('es-ES')}</span>}
        </h1>
      </div>
      <div className="shelves">
        {hasShelf && (
          <nav className="shelf" aria-label={text.which}>
            <ul className="outline">
              {entries.map((entry) => (
                <li key={entry.slug ?? ''}>
                  <Link
                    className="outline__item"
                    to={inboxAddress(entry.slug)}
                    aria-current={entry.slug === form ? 'true' : undefined}
                  >
                    <span className="outline__name">{entry.name}</span>
                    <span className="outline__count">
                      {entry.total.toLocaleString('es-ES')}
                      <span className="visually-hidden">{text.requests(entry.total)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="shelf__forms">
          {hasShelf && (
            <div className="shelf__pick">
              <select
                className="input"
                aria-label={text.which}
                value={form ?? ''}
                onChange={({ target }) => void navigate(inboxAddress(target.value))}
              >
                {entries.map((entry) => (
                  <option key={entry.slug ?? ''} value={entry.slug ?? ''}>
                    {`${entry.name} (${entry.total.toLocaleString('es-ES')})`}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="block">
            {requests.length > 0 ? (
              <RequestsTable name={name} requests={requests} hasForms={hasShelf && form === undefined} />
            ) : (
              <EmptyMessage icon="check" {...(forms.length > 0 ? text.none : text.noForms)} />
            )}
          </div>
          <Pager
            label={text.pages}
            page={page}
            pageSize={pageSize}
            total={total}
            pageAt={(other) => inboxAddress(form, other)}
          />
          {waiting > 0 && <p className="list-note">{text.waiting(waiting)}</p>}
        </div>
      </div>
    </main>
  )
}

interface TableProps {
  name: string
  requests: RequestToReview[]
  /** They can be of several forms, and then each one says of which one it is. */
  hasForms: boolean
}

const RequestsTable = ({ name, requests, hasForms }: TableProps) => (
  <table
    className={`forms forms--inbox${hasForms ? '' : ' forms--inbox-of-one'}`}
    role="table"
    aria-label={name}
  >
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader">{text.columns.number}</th>
        {hasForms && <th role="columnheader">{text.columns.form}</th>}
        <th role="columnheader">{text.columns.person}</th>
        <th role="columnheader">{text.columns.arrived}</th>
        <th role="columnheader">{text.columns.state}</th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      {requests.map((request) => (
        <Row key={`${request.slug}/${request.number}`} request={request} hasForm={hasForms} />
      ))}
    </tbody>
  </table>
)

function Row({ request, hasForm }: { request: RequestToReview; hasForm: boolean }) {
  const { number, slug, title, person, submittedAt, state } = request
  const arrived = new Date(submittedAt)
  const days = daysSince(arrived)
  const more = moreOf(request)
  return (
    <tr role="row">
      <th role="rowheader" className="forms__number">
        <Link className="forms__main" to={`/manage/${slug}/submissions/${number}`}>
          {number}
        </Link>
      </th>
      {hasForm && (
        <td role="cell" className="forms__of">
          {title}
        </td>
      )}
      <td role="cell">{person ?? <span className="forms__nobody">{text.noName}</span>}</td>
      <td role="cell" className="forms__last">
        <time dateTime={submittedAt}>{shortDate(arrived)}</time>
        {days > 1 && <span className="forms__ago"> · {text.ago(days)}</span>}
      </td>
      <td role="cell" className="forms__state">
        <StateName state={state} />
        {more && <span className="forms__more">{more}</span>}
      </td>
    </tr>
  )
}

/** Why it is here again, or who is already with it. */
function moreOf({ isLate, isCorrected, by }: RequestToReview): string | undefined {
  if (isLate) return messages.reviewing.late
  if (isCorrected) return text.corrected
  if (by) return 'name' in by ? by.name : messages.reviewing.you
  return undefined
}
