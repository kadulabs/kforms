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
  byState,
  canEdit,
  type SubmissionRow,
  type SubmissionTable,
} from '@kaduforms/api'
import { formatNumber, languageName, stateName, type Verdict } from '@kaduforms/core'
import { type MouseEvent, type ReactNode, useEffect, useState } from 'react'
import { Link, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import { hideColumns } from '../api.ts'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { dayAndMonth, isPast, tableDate } from '../when.ts'
import { verdictIcons } from '../pages/marked-answer.tsx'
import { StateName } from '../pages/request-state.tsx'
import { useWords } from '../words/reading-in.tsx'
import { AddMenu } from './add-menu.tsx'
import { ColumnsButton, extraColumns } from './columns.tsx'
import { Count } from './count.tsx'
import { coverScores, useCovered } from './covered.ts'
import { DownloadMenu } from './download-menu.tsx'
import { useManagedForm } from './form-layout.tsx'
import { takeSeen } from './last-seen.ts'
import { NothingYet } from './nothing-yet.tsx'
import { NoticeLine, useNotice } from './notice-line.tsx'
import { Pager } from './pager.tsx'
import { mayRelease, type Release, ReleaseDialog } from './release-scores.tsx'
import { SearchBox } from '../pages/search-box.tsx'
import { TellUntold } from './tell-untold.tsx'
import { Unreached } from './unreached.tsx'
import { readView, sortedBy, usualOrder, type View, writeView } from './view.ts'
import { Views } from './views.tsx'
import { WhatIsSeen } from './what-is-seen.tsx'

const text = messages.submissions
const headingId = 'submissions'

/** All that a form has received. */
export function Submissions() {
  const institution = useInstitution()
  const managed = useManagedForm()
  const { slug, title } = managed
  const table = useLoaderData<SubmissionTable>()
  const view = readView(useSearchParams()[0])
  const { total, found, page, pageSize, piles, states } = table
  const isInAll = !view.pile && !view.state
  const [notice, setNotice] = useNotice()
  const [picked, setPicked] = useState<string[]>([])
  const [releasing, setReleasing] = useState<Release>()
  // Only the ones that are in what is seen: another search can have left some of them out.
  const toRelease = mayRelease(managed) ? (table.toRelease ?? []) : []
  const toHide = mayRelease(managed) ? (table.toHide ?? []) : []
  const chosen = {
    toRelease: toRelease.filter((number) => picked.includes(number)),
    toHide: toHide.filter((number) => picked.includes(number)),
  }
  /** What is asked before publishing them. */
  const toPublish = (numbers: string[]): Release => {
    const countOf = (some: string[] = []) => some.filter((number) => numbers.includes(number)).length
    return {
      isReleased: true,
      numbers,
      byLink: countOf(table.readByLink),
      notRead: countOf(table.notRead),
    }
  }
  const isCovered = useCovered() && Boolean(table.hasScores)
  const isInOrderOfScores = view.sort === byScore
  const navigate = useNavigate()
  const hide = async (hidden: string[]) => {
    await hideColumns(slug, hidden)
    // Without seeing it, nobody would know in which order they are.
    const next = view.sort && hidden.includes(view.sort) ? withoutOrder(view) : view
    // To the same address, it reads the table again.
    await navigate({ search: writeView(next) }, { replace: true })
  }
  useEffect(() => {
    // It would say who has the best one.
    if (isCovered && isInOrderOfScores)
      void navigate({ search: writeView(withoutOrder(view)) }, { replace: true })
  }, [isCovered, isInOrderOfScores, navigate, view])
  const isPicking = chosen.toRelease.length + chosen.toHide.length > 0
  const pageAt = (other: number) => `/manage/${slug}${writeView({ ...view, page: other })}`
  return (
    <main className="page page--table">
      <title>{`${messages.managedForm.submissions} · ${title} · ${institution}`}</title>
      {total === 0 ? (
        <>
          <NoticeLine notice={notice} />
          <Discarded total={table.discarded} />
          <NothingYet />
        </>
      ) : (
        <>
          <div className="toolbar toolbar--views">
            <h2 className="toolbar__title" id={headingId} aria-live="polite">
              {text.count(found, total, Boolean(view.search) || !isInAll)}
            </h2>
            <Views current="table" />
            <SearchBox
              search={view.search}
              label={text.search}
              addressOf={(search) => writeView({ ...view, search, page: 1 })}
            />
            <DownloadMenu
              slug={slug}
              view={view}
              found={found}
              filesSize={table.filesSize}
              canBringBack={table.hasTeamSheet ?? false}
            />
            {found > 0 && <ColumnsButton table={table} onHide={hide} />}
            {table.hasScores && <CoverButton isCovered={isCovered} />}
            {managed.state === 'delivered' && canEdit(managed.role) && (
              <>
                {table.untold !== undefined && <TellUntold total={table.untold} say={setNotice} />}
                <AddMenu />
              </>
            )}
            {!isPicking && toRelease.length > 0 ? (
              <button
                type="button"
                className="button button--primary toolbar__last"
                aria-haspopup="dialog"
                onClick={() =>
                  setReleasing({
                    ...toPublish(toRelease),
                    pending: piles?.pending,
                    search: view.search,
                  })
                }
              >
                {messages.release.publishAll}
              </button>
            ) : (
              !isPicking &&
              toHide.length > 0 && (
                <button
                  type="button"
                  className="button toolbar__last"
                  aria-haspopup="dialog"
                  onClick={() => setReleasing({ isReleased: false, numbers: toHide, search: view.search })}
                >
                  {messages.release.hideAll}
                </button>
              )
            )}
            {found > 0 && <SortSelect table={table} view={view} isCovered={isCovered} />}
          </div>
          <NoticeLine notice={notice} />
          <WhatIsSeen />
          <Discarded total={table.discarded} />
          {table.unreached && <Unreached {...table.unreached} say={setNotice} />}
          {states ? <States states={states} view={view} /> : piles && <Piles {...piles} view={view} />}
          {found === 0 && !isInAll && (!view.search || totalIn(table) > 0) ? (
            <div className="block">
              <EmptyMessage {...nothingIn(table, view)}>
                <Link
                  className="button"
                  to={{ search: writeView({ ...view, pile: undefined, state: undefined }) }}
                >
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
              <Table
                table={table}
                view={view}
                isCovered={isCovered}
                {...(toRelease.length + toHide.length > 0 && { picking: { picked, setPicked } })}
              />
              <Pager page={page} pageSize={pageSize} total={found} pageAt={pageAt} />
            </div>
          )}
          {isPicking && (
            <Picked
              {...chosen}
              all={toRelease}
              setPicked={setPicked}
              onRelease={(isReleased, numbers) =>
                setReleasing(isReleased ? toPublish(numbers) : { isReleased, numbers })
              }
            />
          )}
          {releasing && (
            <ReleaseDialog
              {...releasing}
              onDone={(said) => {
                setPicked([])
                setNotice({ text: said })
              }}
              onClose={() => setReleasing(undefined)}
            />
          )}
        </>
      )}
    </main>
  )
}

/** What has arrived by email and is not here. */
function Discarded({ total = 0 }: { total: number | undefined }) {
  const { slug } = useManagedForm()
  const { some, see } = messages.byEmail.discarded
  return (
    total > 0 && (
      <p className="page__text">
        {some(total)} <Link to={`/manage/${slug}/discarded-emails`}>{see(total)}</Link>
      </p>
    )
  )
}

const withoutOrder = ({ sort: _sort, order: _order, page: _page, ...view }: View): View => view

/** To have the table in the sight of others without telling anybody's score. */
const CoverButton = ({ isCovered }: { isCovered: boolean }) => (
  <button type="button" className="button toolbar__cover" onClick={() => coverScores(!isCovered)}>
    <Icon name={isCovered ? 'show' : 'hide'} />
    {isCovered ? text.cover.show : text.cover.hide}
    <span className="toolbar__more"> {text.cover.scores}</span>
  </button>
)

const emptyIcons = {
  pending: 'hit',
  corrected: 'pending',
  unreleased: 'hit',
  released: 'hide',
  changed: 'hit',
} as const

/** What has what is searched, in any pile. */
const totalIn = ({ piles, states = [] }: SubmissionTable) =>
  piles?.all ?? states.reduce((sum, { total }) => sum + total, 0)

/** How it is called the one that is being seen. An old address can have one that the form does not have any more. */
function stateIn({ states = [] }: SubmissionTable, state: View['state']): string | undefined {
  const found = states.find(({ id }) => id === state)
  return found && stateName(found)
}

/** What is said of a pile without anything, or of a state. */
const nothingIn = (table: SubmissionTable, { pile, state }: View) =>
  pile
    ? { icon: emptyIcons[pile], ...text.piles.none[pile] }
    : { icon: 'request' as const, ...text.states.none(stateIn(table, state)) }

/** Of a request, how many are in each state. */
function States({ states, view }: { states: NonNullable<SubmissionTable['states']>; view: View }) {
  const only = (state: View['state']) => ({
    isCurrent: view.state === state,
    to: `?${writeView({ ...view, state, page: 1 }).slice(1)}`,
  })
  const all = states.reduce((sum, { total }) => sum + total, 0)
  return (
    <nav className="counts" aria-label={text.piles.label}>
      <Count total={all} name={text.piles.all} {...only(undefined)} />
      {states
        // Almost nobody does it: it is there when somebody has.
        .filter(({ id, total }) => id !== 'withdrawn' || total > 0 || view.state === id)
        .map(({ id, kind, label, total }) => (
          <Count key={id} total={total} name={label ?? text.states.names[kind](total)} {...only(id)} />
        ))}
    </nav>
  )
}

/** Of a questionnaire that a person has to correct, or whose scores are published, how many are in each moment. */
function Piles({ all, view, ...piles }: NonNullable<SubmissionTable['piles']> & { view: View }) {
  const only = (pile: View['pile']) => ({
    isCurrent: view.pile === pile,
    to: `?${writeView({ ...view, pile, page: 1 }).slice(1)}`,
  })
  return (
    <nav className="counts" aria-label={text.piles.label}>
      <Count total={all} name={text.piles.all} {...only(undefined)} />
      {(['pending', 'corrected', 'unreleased', 'released', 'changed'] as const).map((pile) => {
        const [total, name] = [piles[pile], text.piles[pile]]
        if (total === undefined) return null
        const said = typeof name === 'string' ? name : name(total)
        return <Count key={pile} total={total} name={said} {...only(pile)} />
      })}
    </nav>
  )
}

interface PickedProps {
  toRelease: string[]
  toHide: string[]
  /** The ones whose score can be published. */
  all: string[]
  setPicked: (numbers: string[]) => void
  onRelease: (isReleased: boolean, numbers: string[]) => void
}

/** What can be done with the ones that are chosen. It is always seen, under the table. */
function Picked({ toRelease, toHide, all, setPicked, onRelease }: PickedProps) {
  const { pick, publish, hide } = messages.release
  return (
    <div className="picked" role="group" aria-label={pick.with}>
      <p role="status">
        <strong>{pick.total(toRelease.length + toHide.length)}</strong>
      </p>
      {all.length > toRelease.length && (
        <button type="button" className="link-button" onClick={() => setPicked(all)}>
          {pick.others(all.length)} <span className="picked__which">{pick.unreleased}</span>
        </button>
      )}
      <button type="button" className="link-button" onClick={() => setPicked([])}>
        {messages.confirm.cancel}
      </button>
      <div className="picked__do">
        {toHide.length > 0 && (
          <button
            type="button"
            className="button"
            aria-haspopup="dialog"
            onClick={() => onRelease(false, toHide)}
          >
            {hide.action(toHide.length)}
          </button>
        )}
        {toRelease.length > 0 && (
          <button
            type="button"
            className="button button--primary"
            aria-haspopup="dialog"
            onClick={() => onRelease(true, toRelease)}
          >
            {publish.action(toRelease.length)}
          </button>
        )}
      </div>
    </div>
  )
}

interface TableProps {
  table: SubmissionTable
  view: View
  /** Without anything of the scores. */
  isCovered: boolean
}

/** To choose some of them. */
interface Picking {
  picked: string[]
  setPicked: (numbers: string[]) => void
}

/** Who is looking at it has not hidden it. */
const isShown = ({ hidden }: SubmissionTable, column: string) => !hidden.includes(column)

/** Somebody corrects some of them, or publishes their scores. If not, all of them are the same. */
const hasStates = ({ hasScores, piles }: SubmissionTable) =>
  hasScores && (piles?.pending ?? piles?.unreleased) !== undefined

/** The most that they can have, if it is the same for all the ones that are seen. */
function mostIn({ submissions }: SubmissionTable): number | undefined {
  const [most, ...others] = new Set(submissions.flatMap(({ score }) => (score ? [score.of] : [])))
  return others.length > 0 ? undefined : most
}

function Table({ table, view, isCovered, picking }: TableProps & { picking?: Picking }) {
  const { columns, submissions, hasScores, states } = table
  const { isDelivered } = useManagedForm()
  const pickable = submissions.filter(({ canChangeRelease }) => canChangeRelease).map(({ number }) => number)
  const pick = (numbers: string[], isPicked: boolean) => {
    const others = picking!.picked.filter((number) => !numbers.includes(number))
    picking!.setPicked(isPicked ? [...others, ...numbers] : others)
  }
  const most = mostIn(table)
  const score = text.score(most === undefined ? undefined : formatNumber(most))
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
      <table
        className={hasScores ? 'table table--marked' : states ? 'table table--states' : 'table'}
        role="table"
        aria-labelledby={headingId}
      >
        <thead role="rowgroup">
          <tr role="row">
            <SortHeader
              view={view}
              column={byNumber}
              label={text.number}
              before={
                picking && (
                  <Pick
                    label={messages.release.pick.all}
                    isPicked={
                      pickable.length > 0 && pickable.every((number) => picking.picked.includes(number))
                    }
                    isDisabled={pickable.length === 0}
                    onPick={(isPicked) => pick(pickable, isPicked)}
                  />
                )
              }
            />
            {[{ id: byDate, label: text.date }, ...extraColumns(table, isDelivered)]
              .filter(({ id }) => isShown(table, id))
              .map(({ id, label }) => (
                <SortHeader key={id} view={view} column={id} label={label} />
              ))}
            {states && <SortHeader view={view} column={byState} label={text.state} />}
            {hasScores &&
              (isCovered ? (
                <th role="columnheader" scope="col" className="table__number">
                  <span className="table__plain">{score}</span>
                </th>
              ) : (
                <SortHeader view={view} column={byScore} label={score} isNumber />
              ))}
            {hasStates(table) && (
              <th role="columnheader" scope="col">
                <span className="table__plain">{text.state}</span>
              </th>
            )}
            {columns
              .filter(({ id }) => isShown(table, id))
              .map(({ id, label, kind, isOfTeam }) => (
                <SortHeader
                  key={id}
                  view={view}
                  column={id}
                  label={label}
                  isNumber={kind === 'number'}
                  isOfTeam={isOfTeam}
                />
              ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {submissions.map((submission) => (
            <Row
              key={submission.number}
              submission={submission}
              table={table}
              most={most}
              view={view}
              isCovered={isCovered}
              {...(picking && {
                isPicked: picking.picked.includes(submission.number),
                onPick: (isPicked: boolean) => pick([submission.number], isPicked),
              })}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface PickProps {
  label: string
  isPicked: boolean
  isDisabled?: boolean
  onPick: (isPicked: boolean) => void
}

const Pick = ({ label, isPicked, isDisabled = false, onPick }: PickProps) => (
  <label className="table__pick">
    <input
      className="option__mark"
      type="checkbox"
      aria-label={label}
      checked={isPicked}
      disabled={isDisabled}
      onChange={({ target }) => onPick(target.checked)}
    />
  </label>
)

interface SortHeaderProps {
  view: View
  column: string
  label: string
  isNumber?: boolean
  /** The unit fills it in, and not who answers. */
  isOfTeam?: boolean | undefined
  before?: ReactNode
}

function SortHeader({ view, column, label, isNumber = false, isOfTeam, before }: SortHeaderProps) {
  const navigate = useNavigate()
  const { sort = byDate, order = usualOrder(sort) } = view
  const button = (
    <button
      type="button"
      className="sort"
      onClick={() => navigate({ search: writeView(sortedBy(view, column)) }, { replace: true })}
    >
      {isOfTeam && (
        <span className="sort__whose" title={text.ofTeam}>
          <Icon name="group" />
          <span className="visually-hidden">{text.ofTeam}: </span>
        </span>
      )}
      <span className="sort__text">{label}</span>
      <Icon name="down" />
    </button>
  )
  return (
    <th
      role="columnheader"
      scope="col"
      className={isNumber ? 'table__number' : undefined}
      aria-sort={column === sort ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      {before ? (
        <div className="table__first">
          {before}
          {button}
        </div>
      ) : (
        button
      )}
    </th>
  )
}

/** In a narrow window there are no titles to press. */
function SortSelect({ table, view, isCovered }: TableProps) {
  const { isDelivered } = useManagedForm()
  const navigate = useNavigate()
  const { sort = byDate, order = usualOrder(sort) } = view
  const options = [
    { value: `${byDate} desc`, label: text.newest },
    { value: `${byDate} asc`, label: text.oldest },
    ...(table.hasScores && !isCovered
      ? [
          { value: `${byScore} desc`, label: text.best },
          { value: `${byScore} asc`, label: text.worst },
        ]
      : []),
    ...[
      ...(table.states ? [{ id: byState, label: text.state }] : []),
      ...extraColumns(table, isDelivered),
      ...table.columns,
    ].flatMap(({ id, label }) => [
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
  isPicked?: boolean
  /** Nothing if none can be chosen. */
  onPick?: (isPicked: boolean) => void
}

function Row({ submission, table, most, view, isCovered, isPicked = false, onPick }: RowProps) {
  const { number, submittedAt, changedAt, person, deliveredTo, sender, language, texts } = submission
  const { verdicts, state, correctUntil, notes, isUnanswered } = submission
  const { columns, hasChanges, hasPeople, hasLanguages, hasScores } = table
  const navigate = useNavigate()
  const { slug } = useManagedForm()
  const address = `/manage/${slug}/submissions/${number}${writeView({ ...view, page: 1 })}`
  // The link does the same with the keyboard. To select a text to copy it is not to press it.
  const open = ({ target }: MouseEvent) => {
    if (!(target as Element).closest('a, label') && getSelection()?.isCollapsed !== false)
      void navigate(address)
  }
  return (
    <tr role="row" className={isPicked ? 'table__picked' : undefined} onClick={open}>
      <th role="rowheader" scope="row">
        {onPick && (
          <Pick
            label={messages.release.pick.one(number)}
            isPicked={isPicked}
            isDisabled={!submission.canChangeRelease}
            onPick={onPick}
          />
        )}
        <Link id={number} to={address}>
          {number}
        </Link>
        {isUnanswered && (
          <span className="table__notes table__notes--new" title={messages.conversation.isUnanswered}>
            <Icon name="email" />
            <span className="visually-hidden">{messages.conversation.isUnanswered}</span>
          </span>
        )}
        {notes && (
          <span className="table__notes" title={messages.notes.count(notes)}>
            <Icon name="note" />
            <span className="visually-hidden">{messages.notes.count(notes)}</span>
          </span>
        )}
      </th>
      {isShown(table, byDate) && (
        <td role="cell" className="table__date">
          <time dateTime={submittedAt}>{tableDate(new Date(submittedAt))}</time>
        </td>
      )}
      {hasChanges &&
        isShown(table, byChange) &&
        (changedAt ? (
          <td role="cell" className="table__changed">
            <time dateTime={changedAt}>{tableDate(new Date(changedAt))}</time>
          </td>
        ) : (
          <Answer text="" none={text.neverChanged} />
        ))}
      {hasPeople && isShown(table, byPersonName) && (
        <Answer
          text={person?.name ?? sender?.name ?? ''}
          none={deliveredTo ? messages.deliveries.neverCame : text.nobody}
        />
      )}
      {hasPeople && isShown(table, byPersonEmail) && (
        <Answer text={deliveredTo ?? person?.email ?? sender?.email ?? ''} none={text.nobody} />
      )}
      {hasLanguages && isShown(table, byLanguage) && (
        <Answer text={language ? languageName(language) : ''} none={text.nobody} />
      )}
      {state && (
        <td role="cell" className="table__state">
          <div>
            <StateName state={state} />
            {correctUntil && (
              <span className="table__until">
                {isPast(correctUntil)
                  ? messages.reviewing.late
                  : messages.reviewing.until(dayAndMonth(new Date(correctUntil)))}
              </span>
            )}
          </div>
        </td>
      )}
      {hasScores && (
        <ScoreCells submission={submission} most={most} hasState={hasStates(table)} isCovered={isCovered} />
      )}
      {columns.map(
        ({ id, kind }, index) =>
          isShown(table, id) && (
            <Answer
              key={id}
              text={texts[index]!}
              kind={kind}
              verdict={isCovered ? undefined : verdicts?.[id]}
            />
          ),
      )}
    </tr>
  )
}

interface ScoreProps {
  submission: SubmissionRow
  most: number | undefined
  hasState: boolean
  isCovered: boolean
}

function ScoreCells({ submission: { score, release }, most, hasState, isCovered }: ScoreProps) {
  if (!score)
    return (
      <>
        <Answer text="" />
        {hasState && <Answer text="" />}
      </>
    )
  const { points, of, pending, before } = score
  const said =
    most === undefined ? text.scoreOf(formatNumber(points), formatNumber(of)) : formatNumber(points)
  return (
    <>
      <td role="cell" className="table__number table__score">
        {isCovered ? (
          <>
            <span className="table__cover" aria-hidden="true">
              •••
            </span>
            <span className="visually-hidden">{text.cover.isCovered}</span>
          </>
        ) : pending ? (
          <span className="table__soft">
            {said}
            <span className="visually-hidden"> {text.soFar}</span>
          </span>
        ) : (
          <b>{said}</b>
        )}
        {before !== undefined && !isCovered && (
          <span className="table__before"> {text.before(formatNumber(before))}</span>
        )}
      </td>
      {hasState && (
        <td role="cell" className="table__state">
          {pending ? (
            <span className="table__todo">
              <Icon name="pending" />
              {text.missing(pending)}
            </span>
          ) : release === 'released' ? (
            <span className="table__released">
              <Icon name="show" />
              {text.released}
            </span>
          ) : release ? (
            <span className="table__soft">
              <Icon name="hide" />
              {text.unreleased}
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
