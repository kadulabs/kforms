/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import {
  byChange,
  byDate,
  byNumber,
  byPersonEmail,
  byPersonName,
  type SubmissionRow,
  type SubmissionTable,
} from '@kforms/api'
import { type MouseEvent, useEffect } from 'react'
import { Link, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { tableDate } from '../when.ts'
import { DownloadMenu } from './download-menu.tsx'
import { useManagedForm } from './form-layout.tsx'
import { takeSeen } from './last-seen.ts'
import { MoveButton } from './move-button.tsx'
import { SearchBox } from './search-box.tsx'
import { ShareAddress } from './share-address.tsx'
import { readView, sortedBy, usualOrder, type View, writeView } from './view.ts'

const text = messages.submissions
const headingId = 'submissions'

/** All that a form has received. */
export function Submissions() {
  const institution = useInstitution()
  const { slug, title, state } = useManagedForm()
  const table = useLoaderData<SubmissionTable>()
  const view = readView(useSearchParams()[0])
  const { total, found, page, pageSize } = table
  const pageAt = (other: number) => `/manage/${slug}${writeView({ ...view, page: other })}`
  const first = (page - 1) * pageSize + 1
  return (
    <main className="page page--table">
      <title>{`${messages.managedForm.submissions} · ${title} · ${institution}`}</title>
      {total === 0 ? (
        <div className="block">
          {state === 'draft' ? (
            <EmptyMessage icon="inbox" title={text.draft.title} detail={text.draft.detail}>
              <Link className="button button--primary" to="edit">
                {text.draft.edit}
              </Link>
            </EmptyMessage>
          ) : (
            <EmptyMessage icon="inbox" title={text.none.title} detail={text.none.detail}>
              <ShareAddress slug={slug} />
            </EmptyMessage>
          )}
        </div>
      ) : (
        <>
          <div className="toolbar">
            <h2 className="toolbar__title" id={headingId} aria-live="polite">
              {text.count(found, total, Boolean(view.search))}
            </h2>
            <SearchBox view={view} />
            <DownloadMenu slug={slug} view={view} found={found} filesSize={table.filesSize} />
            {found > 0 && <SortSelect table={table} view={view} />}
          </div>
          {found === 0 ? (
            <div className="block">
              <EmptyMessage
                icon="search"
                title={text.notFound.title(view.search ?? '')}
                detail={text.notFound.detail}
              >
                <Link className="button" to={{ search: writeView({ ...view, search: '' }) }}>
                  {text.notFound.clear}
                </Link>
              </EmptyMessage>
            </div>
          ) : (
            <div className="block block--table">
              <Table table={table} view={view} />
              {found > pageSize && (
                <nav className="pager" aria-label={text.pages}>
                  <p>{text.range(first, Math.min(first + pageSize - 1, found), found)}</p>
                  <MoveButton to={page > 1 ? pageAt(page - 1) : undefined} direction="previous" />
                  <MoveButton to={page * pageSize < found ? pageAt(page + 1) : undefined} direction="next" />
                </nav>
              )}
            </div>
          )}
        </>
      )}
    </main>
  )
}

interface TableProps {
  table: SubmissionTable
  view: View
}

/** Who has sent each one, if it is known of any of them. */
/** The ones that are only there if they have something. */
const extraColumns = ({ hasChanges, hasPeople }: SubmissionTable) => [
  ...(hasChanges ? [{ id: byChange, label: text.changedAt }] : []),
  ...(hasPeople
    ? [
        { id: byPersonName, label: text.personName },
        { id: byPersonEmail, label: text.personEmail },
      ]
    : []),
]

function Table({ table, view }: TableProps) {
  const { columns, hasChanges, hasPeople, submissions } = table
  useEffect(() => {
    const seen = takeSeen()
    const link = seen && document.getElementById(seen)
    if (!link) return
    link.focus({ preventScroll: true })
    link.scrollIntoView({ block: 'center', inline: 'nearest' })
  }, [])
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- To move it with the arrows.
    <div className="table-scroll" role="region" aria-labelledby={headingId} tabIndex={0}>
      <table className="table" role="table" aria-labelledby={headingId}>
        <thead role="rowgroup">
          <tr role="row">
            <SortHeader view={view} column={byNumber} label={text.number} />
            <SortHeader view={view} column={byDate} label={text.date} />
            {extraColumns(table).map(({ id, label }) => (
              <SortHeader key={id} view={view} column={id} label={label} />
            ))}
            {columns.map(({ id, label, kind }) => (
              <SortHeader key={id} view={view} column={id} label={label} isNumber={kind === 'number'} />
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {submissions.map((submission) => (
            <Row
              key={submission.number}
              submission={submission}
              hasChanges={hasChanges}
              hasPeople={hasPeople}
              columns={columns}
              view={view}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface SortHeaderProps {
  view: View
  column: string
  label: string
  isNumber?: boolean
}

function SortHeader({ view, column, label, isNumber = false }: SortHeaderProps) {
  const navigate = useNavigate()
  const { sort = byDate, order = usualOrder(sort) } = view
  return (
    <th
      role="columnheader"
      scope="col"
      className={isNumber ? 'table__number' : undefined}
      aria-sort={column === sort ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <button
        type="button"
        className="sort"
        onClick={() => navigate({ search: writeView(sortedBy(view, column)) }, { replace: true })}
      >
        <span className="sort__text">{label}</span>
        <Icon name="down" />
      </button>
    </th>
  )
}

/** In a narrow window there are no titles to press. */
function SortSelect({ table, view }: TableProps) {
  const navigate = useNavigate()
  const { sort = byDate, order = usualOrder(sort) } = view
  const options = [
    { value: `${byDate} desc`, label: text.newest },
    { value: `${byDate} asc`, label: text.oldest },
    ...[...extraColumns(table), ...table.columns].flatMap(({ id, label }) => [
      { value: `${id} asc`, label: text.by(label) },
      { value: `${id} desc`, label: text.byReversed(label) },
    ]),
  ]
  return (
    <div className="sort-by">
      <select
        className="input"
        aria-label={text.sort}
        value={`${sort} ${order}`}
        onChange={({ target }) => {
          const [column, direction] = target.value.split(' ') as [string, 'asc' | 'desc']
          navigate(
            { search: writeView({ ...view, sort: column, order: direction, page: 1 }) },
            { replace: true },
          )
        }}
      >
        {options.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}

interface RowProps {
  submission: SubmissionRow
  hasChanges: boolean
  hasPeople: boolean
  columns: SubmissionTable['columns']
  view: View
}

function Row({ submission, hasChanges, hasPeople, columns, view }: RowProps) {
  const { number, submittedAt, changedAt, person, texts } = submission
  const navigate = useNavigate()
  const { slug } = useManagedForm()
  const address = `/manage/${slug}/submissions/${number}${writeView({ ...view, page: 1 })}`
  // The link does the same with the keyboard. To select a text to copy it is not to press it.
  const open = ({ target }: MouseEvent) => {
    if (!(target as Element).closest('a') && getSelection()?.isCollapsed !== false) void navigate(address)
  }
  return (
    <tr role="row" onClick={open}>
      <th role="rowheader" scope="row">
        <Link id={number} to={address}>
          {number}
        </Link>
      </th>
      <td role="cell" className="table__date">
        <time dateTime={submittedAt}>{tableDate(new Date(submittedAt))}</time>
      </td>
      {hasChanges &&
        (changedAt ? (
          <td role="cell" className="table__changed">
            <time dateTime={changedAt}>{tableDate(new Date(changedAt))}</time>
          </td>
        ) : (
          <Answer text="" none={text.neverChanged} />
        ))}
      {hasPeople && (
        <>
          <Answer text={person?.name ?? ''} none={text.nobody} />
          <Answer text={person?.email ?? ''} none={text.nobody} />
        </>
      )}
      {columns.map(({ id, kind }, index) => (
        <Answer key={id} text={texts[index]!} kind={kind} />
      ))}
    </tr>
  )
}

interface AnswerProps {
  text: string
  kind?: SubmissionTable['columns'][number]['kind']
  /** What is read if there is nothing. */
  none?: string
}

function Answer({ text: answer, kind, none = messages.unanswered }: AnswerProps) {
  const type = kind === 'number' ? 'table__number' : ''
  if (answer)
    return (
      <td role="cell" className={`table__answer ${type}`}>
        {kind === 'file' ? <FileNames names={answer.split(' / ')} /> : answer}
      </td>
    )
  return (
    <td role="cell" className={type}>
      <span className="table__none" aria-hidden="true">
        –
      </span>
      <span className="visually-hidden">{none}</span>
    </td>
  )
}

/** Its name, or how many there are: all of them are in the page of the submission. */
const FileNames = ({ names }: { names: string[] }) => (
  <span className="table__files">
    <Icon name="attach" />
    <span>{names.length === 1 ? names[0] : text.files(names.length)}</span>
  </span>
)
