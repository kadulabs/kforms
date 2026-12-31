/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { Handover, ManagedForm, ManagedFormList, Role } from '@kforms/api'
import { Link, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { dayBefore, shortDate } from '../when.ts'
import { FormState } from './form-state.tsx'
import { usePerson } from './layout.tsx'
import { findForms, type FormsView, kindsOf, readFormsView, writeFormsView } from './my-forms-view.ts'
import { NoticeLine, useNotice } from './notice-line.tsx'
import { SearchBox } from './search-box.tsx'

const text = messages.myForms
/** With these, or fewer, all of them are seen at once. */
const fewForms = 7

/** The forms that somebody has created or can see. */
export function MyForms() {
  const institution = useInstitution()
  const { forms, trashed, handovers } = useLoaderData<ManagedFormList>()
  const [notice, setNotice] = useNotice()
  const { mayCreateForms } = usePerson()
  const view = readFormsView(useSearchParams()[0])
  return (
    <main className="page page--list">
      <title>{`${messages.manage.myForms} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {messages.manage.myForms}
          {forms.length > 0 && <span className="toolbar__count"> {forms.length}</span>}
        </h1>
        {(forms.length > fewForms || view.search) && (
          <SearchBox
            search={view.search}
            label={text.search}
            addressOf={(search) => writeFormsView({ ...view, search })}
          />
        )}
        {trashed > 0 && (
          <Link className="toolbar__link" to="/manage/trash">
            <Icon name="remove" />
            {messages.trash.title} <span className="toolbar__count">{trashed}</span>
          </Link>
        )}
        {mayCreateForms && forms.length > 0 && <CreateForm />}
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      {handovers.map((handover) => (
        <Offered key={handover.slug} handover={handover} />
      ))}
      {forms.length > 0 ? (
        <Shelves forms={forms} view={view} />
      ) : (
        <div className="block">
          <NoForms />
        </div>
      )}
    </main>
  )
}

/** Another person wants to hand over a form to it. */
function Offered({ handover }: { handover: Handover }) {
  const { slug, title: written, by, group, until } = handover
  const title = written.trim() || text.untitled
  const { wants, see, about } = messages.handover.offered
  return (
    <div className="notice notice--changed">
      <p>
        <strong>{by}</strong>
        {wants(title, group)} {messages.handover.until(dayBefore(new Date(until)), group !== undefined)}
      </p>
      <Link className="link-button" to={`/handover/${slug}`}>
        {see}
        <span className="visually-hidden">{about(title)}</span>
      </Link>
    </div>
  )
}

const CreateForm = () => (
  <Link className="button button--primary" to="/manage/new">
    <Icon name="plus" />
    {text.create}
  </Link>
)

interface ShelvesProps {
  forms: ManagedForm[]
  view: FormsView
}

/** The ones of each kind, if there are of several. At their side, or in a field over them if there is no room. */
function Shelves({ forms, view }: ShelvesProps) {
  const navigate = useNavigate()
  const kinds = kindsOf(forms)
  const found = findForms(forms, view)
  const { role, search } = view
  const { label, all, forms: unit } = text.kinds
  const nameOf = (kind: Role | undefined) => (kind ? text.kinds[kind] : all)
  const addressOf = (kind: Role | undefined) =>
    `/manage${writeFormsView({ ...(kind && { role: kind }), ...(search && { search }) })}`
  return (
    <div className="shelves">
      {kinds.length > 0 && (
        <nav className="shelf" aria-label={label}>
          <ul className="outline">
            {kinds.map(({ role: kind, total }) => (
              <li key={nameOf(kind)}>
                <Link
                  className="outline__item"
                  to={addressOf(kind)}
                  aria-current={kind === role ? 'true' : undefined}
                >
                  <span className="outline__name">{nameOf(kind)}</span>
                  <span className="outline__count">
                    {total.toLocaleString('es-ES')}
                    <span className="visually-hidden">{unit(total)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="shelf__forms">
        {kinds.length > 0 && (
          <div className="shelf__pick">
            <select
              className="input"
              aria-label={label}
              value={role ?? ''}
              onChange={({ target }) =>
                void navigate(addressOf((target.value || undefined) as Role | undefined))
              }
            >
              {kinds.map(({ role: kind, total }) => (
                <option key={nameOf(kind)} value={kind ?? ''}>
                  {`${nameOf(kind)} (${total.toLocaleString('es-ES')})`}
                </option>
              ))}
            </select>
          </div>
        )}
        <p className="visually-hidden" role="status">
          {search && text.found(found.length)}
        </p>
        <div className="block">
          {found.length > 0 ? (
            <Forms name={role ? nameOf(role) : messages.manage.myForms} forms={found} />
          ) : (
            <NoneFound search={search} />
          )}
        </div>
      </div>
    </div>
  )
}

function NoneFound({ search }: { search: string | undefined }) {
  const { title, detail, see } = text.none
  return (
    <EmptyMessage icon="search" title={title} detail={search ? detail(search) : ''}>
      <Link className="button" to="/manage">
        {see}
      </Link>
    </EmptyMessage>
  )
}

function Forms({ name, forms }: { name: string; forms: ManagedForm[] }) {
  const { columns } = text
  return (
    <table className="forms forms--mine" role="table" aria-label={name}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">{columns.title}</th>
          <th role="columnheader" className="forms__address">
            {columns.address}
          </th>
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

const canIcons = { owner: 'group', editor: 'pencil', viewer: 'show' } as const

function Row({ form }: { form: ManagedForm }) {
  const { slug, state, submissions, lastSubmissionAt, role, owner, isOfGroup } = form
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
        {role === 'owner' && !isOfGroup ? (
          text.own
        ) : (
          <>
            <span>
              <span className="forms__unit">{text.of}</span>
              {owner}
            </span>
            <span className="forms__can">
              <Icon name={canIcons[role]} />
              {text.can[role]}
            </span>
          </>
        )}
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
        {role !== 'viewer' && (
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
