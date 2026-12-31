/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import {
  byChange,
  byDate,
  byLanguage,
  byNumber,
  byPersonEmail,
  byPersonName,
  byScore,
  type SubmissionRow,
  type SubmissionTable,
} from '@kforms/api'
import { formatNumber, languageName, type Verdict } from '@kforms/core'
import { type MouseEvent, useEffect } from 'react'
import { Link, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { tableDate } from '../when.ts'
import { verdictIcons } from '../pages/marked-answer.tsx'
import { useWords } from '../words/reading-in.tsx'
import { Count } from './count.tsx'
import { DownloadMenu } from './download-menu.tsx'
import { useManagedForm } from './form-layout.tsx'
import { takeSeen } from './last-seen.ts'
import { NothingYet } from './nothing-yet.tsx'
import { NoticeLine, useNotice } from './notice-line.tsx'
import { Pager } from './pager.tsx'
import { SearchBox } from './search-box.tsx'
import { readView, sortedBy, usualOrder, type View, writeView } from './view.ts'
import { Views } from './views.tsx'

const text = messages.submissions
const headingId = 'submissions'

/** All that a form has received. */
export function Submissions() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const table = useLoaderData<SubmissionTable>()
  const view = readView(useSearchParams()[0])
  const { total, found, page, pageSize, piles } = table
  const [notice] = useNotice()
  const pageAt = (other: number) => `/manage/${slug}${writeView({ ...view, page: other })}`
  return (
    <main className="page page--table">
      <title>{`${messages.managedForm.submissions} · ${title} · ${institution}`}</title>
      {total === 0 ? (
        <>
          <NoticeLine notice={notice} />
          <NothingYet />
        </>
      ) : (
        <>
          <div className="toolbar toolbar--views">
            <h2 className="toolbar__title" id={headingId} aria-live="polite">
              {text.count(found, total, Boolean(view.search ?? view.pile))}
            </h2>
            <Views current="table" />
            <SearchBox
              search={view.search}
              label={text.search}
              addressOf={(search) => writeView({ ...view, search, page: 1 })}
            />
            <DownloadMenu slug={slug} view={view} found={found} filesSize={table.filesSize} />
            {found > 0 && <SortSelect table={table} view={view} />}
          </div>
          <NoticeLine notice={notice} />
          {piles && <Piles {...piles} view={view} />}
          {found === 0 && view.pile && (!view.search || (piles && piles.pending + piles.corrected > 0)) ? (
            <div className="block">
              <EmptyMessage
                icon={view.pile === 'pending' ? 'hit' : 'pending'}
                {...text.piles.none[view.pile]}
              >
                <Link className="button" to={{ search: writeView({ ...view, pile: undefined }) }}>
                  {text.piles.seeAll}
                </Link>
              </EmptyMessage>
            </div>
          ) : found === 0 ? (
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
              <Pager page={page} pageSize={pageSize} total={found} pageAt={pageAt} />
            </div>
          )}
        </>
      )}
    </main>
  )
}

/** Of a questionnaire that a person has to correct, the ones that are still to be corrected, and the others. */
function Piles({ pending, corrected, view }: { pending: number; corrected: number; view: View }) {
  const { label, all, pending: toCorrect, corrected: done } = text.piles
  const only = (pile: View['pile']) => ({
    isCurrent: view.pile === pile,
    to: `?${writeView({ ...view, pile, page: 1 }).slice(1)}`,
  })
  return (
    <nav className="counts" aria-label={label}>
      <Count total={pending + corrected} name={all} {...only(undefined)} />
      <Count total={pending} name={toCorrect} {...only('pending')} />
      <Count total={corrected} name={done(corrected)} {...only('corrected')} />
    </nav>
  )
}

interface TableProps {
  table: SubmissionTable
  view: View
}

/** The ones that are only there if they have something. */
const extraColumns = ({ hasChanges, hasPeople, hasLanguages }: SubmissionTable) => [
  ...(hasChanges ? [{ id: byChange, label: text.changedAt }] : []),
  ...(hasPeople
    ? [
        { id: byPersonName, label: text.personName },
        { id: byPersonEmail, label: text.personEmail },
      ]
    : []),
  ...(hasLanguages ? [{ id: byLanguage, label: text.language }] : []),
]

/** The most that they can have, if it is the same for all the ones that are seen. */
function mostIn({ submissions }: SubmissionTable): number | undefined {
  const [most, ...others] = new Set(submissions.flatMap(({ score }) => (score ? [score.of] : [])))
  return others.length > 0 ? undefined : most
}

function Table({ table, view }: TableProps) {
  const { columns, submissions, hasScores, piles } = table
  const most = mostIn(table)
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
      <table className={hasScores ? 'table table--marked' : 'table'} role="table" aria-labelledby={headingId}>
        <thead role="rowgroup">
          <tr role="row">
            <SortHeader view={view} column={byNumber} label={text.number} />
            <SortHeader view={view} column={byDate} label={text.date} />
            {extraColumns(table).map(({ id, label }) => (
              <SortHeader key={id} view={view} column={id} label={label} />
            ))}
            {hasScores && (
              <SortHeader
                view={view}
                column={byScore}
                label={text.score(most === undefined ? undefined : formatNumber(most))}
                isNumber
              />
            )}
            {hasScores && piles && (
              <th role="columnheader" scope="col">
                <span className="table__plain">{text.state}</span>
              </th>
            )}
            {columns.map(({ id, label, kind }) => (
              <SortHeader key={id} view={view} column={id} label={label} isNumber={kind === 'number'} />
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {submissions.map((submission) => (
            <Row key={submission.number} submission={submission} table={table} most={most} view={view} />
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
    ...(table.hasScores
      ? [
          { value: `${byScore} desc`, label: text.best },
          { value: `${byScore} asc`, label: text.worst },
        ]
      : []),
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

interface RowProps extends TableProps {
  submission: SubmissionRow
  /** Said once, in the title of the column. */
  most: number | undefined
}

function Row({ submission, table, most, view }: RowProps) {
  const { number, submittedAt, changedAt, person, language, texts, score, verdicts } = submission
  const { columns, hasChanges, hasPeople, hasLanguages, hasScores, piles } = table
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
      {hasLanguages && <Answer text={language ? languageName(language) : ''} none={text.nobody} />}
      {hasScores && <ScoreCells score={score} most={most} isByPerson={Boolean(piles)} />}
      {columns.map(({ id, kind }, index) => (
        <Answer key={id} text={texts[index]!} kind={kind} verdict={verdicts?.[id]} />
      ))}
    </tr>
  )
}

interface ScoreProps {
  score: SubmissionRow['score']
  most: number | undefined
  isByPerson: boolean
}

function ScoreCells({ score, most, isByPerson }: ScoreProps) {
  if (!score)
    return (
      <>
        <Answer text="" />
        {isByPerson && <Answer text="" />}
      </>
    )
  const { points, of, pending } = score
  const said =
    most === undefined ? text.scoreOf(formatNumber(points), formatNumber(of)) : formatNumber(points)
  return (
    <>
      <td role="cell" className="table__number table__score">
        {pending ? (
          <span className="table__soft">
            {said}
            <span className="visually-hidden"> {text.soFar}</span>
          </span>
        ) : (
          <b>{said}</b>
        )}
      </td>
      {isByPerson && (
        <td role="cell" className="table__state">
          {pending ? (
            <span className="table__todo">
              <Icon name="pending" />
              {text.missing(pending)}
            </span>
          ) : (
            text.corrected
          )}
        </td>
      )}
    </>
  )
}

interface AnswerProps {
  text: string
  /** Whether it is right, if it is known. */
  verdict?: Verdict | undefined
  kind?: SubmissionTable['columns'][number]['kind']
  /** What is read if there is nothing. */
  none?: string
}

function Answer({ text: answer, verdict, kind, none = messages.unanswered }: AnswerProps) {
  const { marks } = useWords()
  const type = kind === 'number' ? 'table__number' : ''
  if (answer)
    return (
      <td role="cell" className={`table__answer ${type}`}>
        {verdict && (
          <>
            <Icon name={verdictIcons[verdict]} />
            <span className="visually-hidden">{marks.verdicts[verdict]}: </span>
          </>
        )}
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
