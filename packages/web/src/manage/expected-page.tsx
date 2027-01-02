/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import {
  type Expected,
  type ExpectedAnswers,
  type ExpectedOption,
  type ExpectedState,
  longestReason,
  stateOfExpected,
} from '@kaduforms/api'
import { useState } from 'react'
import { Link, useLoaderData, useNavigate, useRevalidator, useSearchParams } from 'react-router'
import { expectedDownload, markNotNeeded } from '../api.ts'
import { TextProperty } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, type IconName, useInstitution } from '../pages/parts.tsx'
import { shortDate, shortDeadline } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { Count } from './count.tsx'
import {
  countStates,
  type ExpectedGroup,
  type ExpectedView,
  findExpected,
  pageSize,
  readExpectedView,
  writeExpectedView,
} from './expected-view.ts'
import { useManagedForm } from './form-layout.tsx'
import { type Notice, NoticeLine } from './notice-line.tsx'
import { Pager } from './pager.tsx'
import { SearchBox } from './search-box.tsx'
import { Views } from './views.tsx'

const text = messages.expected
const headingId = 'expected'

/** What has arrived of what was awaited, and what is missing. */
export function ExpectedPage() {
  const institution = useInstitution()
  const { title } = useManagedForm()
  const { questions } = useLoaderData<Expected>()
  const view = readExpectedView(useSearchParams()[0])
  const question = questions.find(({ id }) => id === view.question) ?? questions[0]!
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Awaited key={question.id} questions={questions} question={question} view={view} />
    </main>
  )
}

interface AwaitedProps {
  questions: ExpectedAnswers[]
  question: ExpectedAnswers
  view: ExpectedView
}

function Awaited({ questions, question, view }: AwaitedProps) {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [picked, setPicked] = useState<string[]>([])
  const [notice, setNotice] = useState<Notice>()
  const [isAsking, setIsAsking] = useState(false)
  const { groups, found, page, options } = findExpected(question, view)
  // Another search can have left some of them out.
  const chosen = options.filter(({ id }) => picked.includes(id))
  const toLeaveOut = chosen.filter((option) => stateOfExpected(option) === 'missing')
  const toPutBack = chosen.filter((option) => stateOfExpected(option) === 'not-needed')
  const mark = async (some: string[], reason?: string) => {
    await markNotNeeded(slug, question.id, { options: some, ...(reason && { reason }) })
    await revalidate()
    setPicked([])
  }
  const putBack = async (some: ExpectedOption[]) => {
    try {
      await mark(some.map(({ id }) => id))
      setNotice({ text: text.isBack(some.map(({ label }) => label)) })
    } catch {
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  const leaveOut = async (reason: string) => {
    await mark(
      toLeaveOut.map(({ id }) => id),
      reason,
    )
    setIsAsking(false)
    setNotice({
      text: text.isOut(toLeaveOut.map(({ label }) => label)),
      undo: () => putBack(toLeaveOut),
    })
  }
  return (
    <>
      <div className="toolbar toolbar--views">
        <h2 className="toolbar__title" id={headingId}>
          {text.title}
        </h2>
        <Views current="missing" />
        <Deadline />
        <SearchBox
          search={view.search}
          label={text.search}
          addressOf={(search) => writeExpectedView({ ...view, search, page: 1 })}
        />
        <a className="button" href={expectedDownload(slug)} download>
          {messages.submissions.download}
        </a>
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      {questions.length > 1 && <ChooseQuestion questions={questions} current={question.id} />}
      <Counts options={question.options} view={view} />
      <Others {...question} />
      <div className="block">
        {found === 0 ? (
          <Nothing view={view} />
        ) : (
          <>
            <Table
              question={question}
              groups={groups}
              picked={picked}
              pickable={options.filter((option) => stateOfExpected(option) !== 'arrived').map(({ id }) => id)}
              setPicked={setPicked}
            />
            <Pager
              label={text.pages}
              page={page}
              pageSize={pageSize}
              total={found}
              pageAt={(other) => `/manage/${slug}/missing${writeExpectedView({ ...view, page: other })}`}
            />
          </>
        )}
      </div>
      {chosen.length > 0 && (
        <div className="picked" role="group" aria-label={messages.collections.pick.with}>
          <p role="status">
            <strong>{text.chosen(chosen.length)}</strong>
          </p>
          <button type="button" className="link-button" onClick={() => setPicked([])}>
            {messages.confirm.cancel}
          </button>
          <div className="picked__do">
            {toPutBack.length > 0 && (
              <button type="button" className="button" onClick={() => void putBack(toPutBack)}>
                {text.putBack(toPutBack.length)}
              </button>
            )}
            {toLeaveOut.length > 0 && (
              <button
                type="button"
                className="button"
                aria-haspopup="dialog"
                onClick={() => setIsAsking(true)}
              >
                {text.leaveOut.action(toLeaveOut.length)}
              </button>
            )}
          </div>
        </div>
      )}
      {isAsking && (
        <WhyNotNeeded
          options={toLeaveOut.map(({ label }) => label)}
          onConfirm={leaveOut}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}

/** Until when something else can arrive. */
function Deadline() {
  const { state, closesAt } = useManagedForm()
  return (
    <p className="toolbar__facts">
      {state === 'open' && closesAt && <span>{text.until(shortDeadline(new Date(closesAt)))}</span>}
      {(state === 'closed' || state === 'suspended') && <span>{text.closed}</span>}
    </p>
  )
}

function ChooseQuestion({ questions, current }: { questions: ExpectedAnswers[]; current: string }) {
  const navigate = useNavigate()
  return (
    <div className="awaited">
      <label htmlFor="awaited">{text.question}</label>
      <select
        id="awaited"
        className="input"
        value={current}
        onChange={({ target }) =>
          void navigate({ search: writeExpectedView({ question: target.value }) }, { replace: true })
        }
      >
        {questions.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Each number leads to the ones that it counts. */
function Counts({ options, view }: { options: ExpectedOption[]; view: ExpectedView }) {
  const totals = countStates(options)
  const needed = totals.arrived + totals.missing
  const only = (show: ExpectedView['show']) => ({
    isCurrent: view.show === show,
    to: writeExpectedView({ ...without(view), ...(show && { show }) }),
  })
  const { counts } = text
  return (
    <nav className="counts" aria-label={counts.label}>
      <Count total={totals.missing} name={counts.missing(totals.missing)} {...only(undefined)} />
      <Count
        total={totals.arrived}
        {...(needed > 0 && { part: totals.arrived / needed })}
        name={counts.arrived(totals.arrived)}
        {...only('arrived')}
      />
      {(totals['not-needed'] > 0 || view.show === 'not-needed') && (
        <Count
          total={totals['not-needed']}
          name={counts['not-needed'](totals['not-needed'])}
          {...only('not-needed')}
        />
      )}
      <Count total={options.length} name={counts.all} {...only('all')} />
    </nav>
  )
}
const without = ({ show: _show, page: _page, ...view }: ExpectedView): ExpectedView => view

/** What says something that is not in the list: it can be what seems to be missing. */
function Others({ others: { total, latest } }: ExpectedAnswers) {
  const { slug } = useManagedForm()
  if (total === 0) return null
  return (
    <div className="notice">
      <p>
        {text.others(total)}{' '}
        {latest.map(({ number, text: said }, index) => (
          <span key={number}>
            {index > 0 && ', '}
            <Link to={`/manage/${slug}/submissions/${number}`}>{said || number}</Link>
          </span>
        ))}
        {total > latest.length && ` ${text.more(total - latest.length)}`}.
      </p>
    </div>
  )
}

function Nothing({ view }: { view: ExpectedView }) {
  const { none } = text
  const { icon, title, detail } = view.search
    ? { icon: 'search' as const, title: text.notFound(view.search), detail: undefined }
    : view.show === undefined
      ? { icon: 'hit' as const, ...none.missing }
      : {
          icon: 'inbox' as const,
          title: view.show === 'arrived' ? none.arrived : none.notNeeded,
          detail: undefined,
        }
  return (
    <EmptyMessage icon={icon} title={title} {...(detail && { detail })}>
      <Link className="button" to={writeExpectedView({ ...without(view), search: '', show: 'all' })}>
        {text.seeAll}
      </Link>
    </EmptyMessage>
  )
}

const looks: Record<ExpectedState, { icon: IconName; kind: string }> = {
  arrived: { icon: 'form-open', kind: 'open' },
  missing: { icon: 'clock', kind: 'waiting' },
  'not-needed': { icon: 'form-closed', kind: 'closed' },
}

interface TableProps {
  question: ExpectedAnswers
  groups: ExpectedGroup[]
  picked: string[]
  /** All the ones that are being seen and can be chosen. */
  pickable: string[]
  setPicked: (options: string[]) => void
}

function Table({ question, groups, picked, pickable, setPicked }: TableProps) {
  const { columns } = text
  const { groupedBy } = question
  const toggle = (id: string, isPicked: boolean) =>
    setPicked(isPicked ? [...picked, id] : picked.filter((each) => each !== id))
  return (
    <table className="forms forms--expected" role="table" aria-labelledby={headingId}>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col" className="forms__pick">
            {pickable.length > 0 ? (
              <label>
                <input
                  className="option__mark"
                  type="checkbox"
                  aria-label={text.pickAll}
                  checked={pickable.every((id) => picked.includes(id))}
                  onChange={({ target }) => setPicked(target.checked ? pickable : [])}
                />
              </label>
            ) : (
              <span className="visually-hidden">{messages.collections.pick.column}</span>
            )}
          </th>
          <th role="columnheader" scope="col">
            {question.label}
          </th>
          <th role="columnheader" scope="col">
            {columns.state}
          </th>
          <th role="columnheader" scope="col">
            {columns.submissions}
          </th>
        </tr>
      </thead>
      {groups.map(({ name, arrived, needed, options }) => (
        <tbody key={name ?? ''} role="rowgroup">
          {groupedBy && (
            <tr role="row" className="forms__group">
              <th role="rowheader" scope="rowgroup">
                {name ?? text.noGroup} <small>{text.of(arrived, needed)}</small>
              </th>
            </tr>
          )}
          {options.map((option) => (
            <Row
              key={option.id}
              option={option}
              isPicked={picked.includes(option.id)}
              onPick={(isPicked) => toggle(option.id, isPicked)}
            />
          ))}
        </tbody>
      ))}
    </table>
  )
}

interface RowProps {
  option: ExpectedOption
  isPicked: boolean
  onPick: (isPicked: boolean) => void
}

function Row({ option, isPicked, onPick }: RowProps) {
  const { slug } = useManagedForm()
  const { label, total, latest, notNeeded } = option
  const state = stateOfExpected(option)
  const { icon, kind } = looks[state]
  return (
    <tr role="row">
      <td role="cell" className="forms__pick">
        {state !== 'arrived' && (
          <label>
            <input
              className="option__mark"
              type="checkbox"
              aria-label={messages.collections.pick.one(label)}
              checked={isPicked}
              onChange={({ target }) => onPick(target.checked)}
            />
          </label>
        )}
      </td>
      <th role="rowheader" scope="row">
        {label}
      </th>
      <td role="cell">
        <span className={`state state--${kind}`}>
          <Icon name={icon} />
          {text.states[state]}
        </span>
      </td>
      <td role="cell" className="forms__arrived">
        {state === 'not-needed' ? (
          <span>
            {notNeeded!.reason}{' '}
            <small>{text.saidBy(notNeeded!.by, shortDate(new Date(notNeeded!.at)))}</small>
          </span>
        ) : (
          latest.length > 0 && (
            <ul>
              {latest.map(({ number, submittedAt, person }) => (
                <li key={number}>
                  <Link to={`/manage/${slug}/submissions/${number}`}>{number}</Link>{' '}
                  <span>{[person, shortDate(new Date(submittedAt))].filter(Boolean).join(', ')}</span>
                </li>
              ))}
              {total > latest.length && <li>{text.more(total - latest.length)}</li>}
            </ul>
          )
        )}
      </td>
    </tr>
  )
}

interface WhyProps {
  /** Their names. */
  options: string[]
  onConfirm: (reason: string) => Promise<void>
  onClose: () => void
}

/** Why nothing has to arrive of some of them. */
function WhyNotNeeded({ options, onConfirm, onClose }: WhyProps) {
  const [reason, setReason] = useState('')
  const [isMissing, setIsMissing] = useState(false)
  const { leaveOut } = text
  const confirm = async () => {
    if (reason.trim()) return onConfirm(reason.trim())
    setIsMissing(true)
    document.getElementById('reason')!.focus()
    return undefined
  }
  return (
    <Confirm
      isForm
      title={leaveOut.ask(options)}
      detail={leaveOut.detail(options.length)}
      action={leaveOut.action(options.length)}
      onConfirm={confirm}
      onClose={onClose}
    >
      <TextProperty
        id="reason"
        label={leaveOut.why}
        help={leaveOut.whyHelp}
        isRequired
        problem={isMissing ? leaveOut.missing : undefined}
        maxLength={longestReason}
        value={reason}
        onChange={(next) => {
          setReason(next)
          setIsMissing(false)
        }}
      />
    </Confirm>
  )
}
