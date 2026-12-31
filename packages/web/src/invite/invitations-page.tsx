/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import type { InvitationTable, Invitee, InviteeState } from '@kforms/api'
import { useEffect, useState } from 'react'
import { Link, useLoaderData, useRevalidator, useSearchParams } from 'react-router'
import { inviteAgain, removeInvitee, restoreInvitee } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { type Notice, NoticeLine, useNotice } from '../manage/notice-line.tsx'
import { Pager } from '../manage/pager.tsx'
import { SearchBox } from '../manage/search-box.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, type IconName, useInstitution } from '../pages/parts.tsx'
import { shortDate } from '../when.ts'
import { useSendsEmail } from './invite-block.tsx'
import { inviteeStates, readInviteeView, writeInviteeView } from './view.ts'

const text = messages.invitations
/** While they are being sent, in milliseconds. */
const nextLook = 3000

/** Who has been invited, what has happened with each one, and the way to write to them again. */
export function InvitationsPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const table = useLoaderData<InvitationTable>()
  const view = readInviteeView(useSearchParams()[0])
  const { invited, isAnonymous, sending, invitees, found, page, pageSize } = table
  const [arrived] = useNotice()
  const [notice, setNotice] = useState<Notice>()
  const { revalidate } = useRevalidator()
  const isSending = sending !== undefined
  useEffect(() => {
    if (!isSending) return undefined
    const timer = setInterval(() => void revalidate(), nextLook)
    return () => clearInterval(timer)
  }, [isSending, revalidate])

  const orFail = async (action: () => Promise<Notice | undefined>) => {
    try {
      const next = await action()
      await revalidate()
      setNotice(next)
    } catch {
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  const again = ({ id }: Invitee) => orFail(async () => void (await inviteAgain(slug, id)))
  const remove = ({ id, email, state }: Invitee) =>
    orFail(async () => {
      await removeInvitee(slug, id)
      return {
        text: isAnonymous
          ? text.removedAnonymous(email)
          : text.removed(email, !['waiting', 'failed'].includes(state)),
        undo: () => orFail(async () => void (await restoreInvitee(slug, id))),
      }
    })
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}/share`}>
        <Icon name="back" />
        {text.invite.back}
      </Link>
      <div className="toolbar">
        <h2 className="toolbar__title" id="invited">
          {text.title}
        </h2>
        {invited > 0 && (
          <SearchBox
            search={view.search}
            label={text.search}
            addressOf={(search) => writeInviteeView({ ...view, search, page: 1 })}
          />
        )}
        <WhatNext {...table} />
      </div>
      <WhyNotNow {...table} />
      {isAnonymous && <p className="page__text">{text.anonymous}</p>}
      <NoticeLine notice={notice} />
      <div role="status">
        {!sending && !notice && arrived && (
          <div className="notice">
            <p>{arrived.text}</p>
          </div>
        )}
      </div>
      {sending && <Sending {...sending} />}
      {invited > 0 && <Counts table={table} current={view.state} />}
      <div className="block">
        {invited === 0 ? (
          <EmptyMessage icon="email" title={text.empty.title} detail={text.empty.detail} />
        ) : found === 0 ? (
          <EmptyMessage icon="search" title={view.search ? text.notFound(view.search) : text.nobody}>
            <Link className="button" to="?">
              {text.seeAll}
            </Link>
          </EmptyMessage>
        ) : (
          <>
            <table
              className={`forms forms--invited${isAnonymous ? ' forms--anonymous' : ''}`}
              role="table"
              aria-labelledby="invited"
            >
              <Head isAnonymous={isAnonymous} />
              <tbody role="rowgroup">
                {invitees.map((invitee) => (
                  <Row
                    key={invitee.id}
                    invitee={invitee}
                    isAnonymous={isAnonymous}
                    onAgain={() => void again(invitee)}
                    onRemove={() => void remove(invitee)}
                  />
                ))}
              </tbody>
            </table>
            <Pager
              label={text.pages}
              page={page}
              pageSize={pageSize}
              total={found}
              pageAt={(other) =>
                `/manage/${slug}/share/invitations${writeInviteeView({ ...view, page: other })}`
              }
            />
          </>
        )}
      </div>
    </main>
  )
}

/** The ones that are still waiting for somebody to answer. In an anonymous form it is not known whether they are. */
const awaited = ({ isAnonymous, states }: InvitationTable) =>
  (isAnonymous ? states.sent : states.unanswered) ?? 0

function WhatNext(table: InvitationTable) {
  const { slug, state, stopped } = useManagedForm()
  const { canRemind, toRemind, isAnonymous, invited, states } = table
  const { next } = text
  if (!useSendsEmail() || stopped || state === 'closed') return null
  const remind =
    isAnonymous || toRemind === undefined
      ? next.remindUnknown
      : canRemind && toRemind < (states.unanswered ?? 0)
        ? next.remindSome(toRemind)
        : next.remind(states.unanswered ?? 0)
  return (
    <>
      <Link className="button" to={`/manage/${slug}/share/invite`}>
        <Icon name="plus" />
        {invited > 0 ? next.inviteMore : text.block.invite}
      </Link>
      {canRemind ? (
        <Link className="button button--primary" to={`/manage/${slug}/share/remind`}>
          <Icon name="bell" />
          {remind}
        </Link>
      ) : (
        awaited(table) > 0 && (
          <button type="button" className="button" aria-disabled aria-describedby="when">
            <Icon name="bell" />
            {remind}
          </button>
        )
      )}
    </>
  )
}

function WhyNotNow(table: InvitationTable) {
  const { slug, state, stopped } = useManagedForm()
  const { next } = text
  if (!useSendsEmail()) return <p className="page__text">{next.noServer}</p>
  if (stopped) return <p className="page__text">{text.block.stopped}</p>
  if (state === 'closed')
    return (
      <div className="notice notice--changed">
        <p>{text.block.closed}</p>
        <Link className="link-button" to={`/manage/${slug}/settings`}>
          {messages.share.open}
        </Link>
      </div>
    )
  if (table.canRemind || awaited(table) === 0) return null
  return (
    <p className="page__text" id="when">
      {next.notYet}
    </p>
  )
}

/** How many have gone. Of the reminders of an anonymous form, only that they are going. */
function Sending({ isReminder, sent, total }: NonNullable<InvitationTable['sending']>) {
  const { sending } = text
  return (
    <div className="sending">
      <p id="sending">
        {sent === undefined || total === undefined
          ? sending.unknown
          : sending[isReminder ? 'reminders' : 'invitations'](sent, total)}
      </p>
      <progress className="done__bar" value={sent} max={total ?? 1} aria-labelledby="sending" />
      <p>{sending.canLeave}</p>
    </div>
  )
}

/** Each number leads to the ones that it counts. */
function Counts({ table, current }: { table: InvitationTable; current: InviteeState | undefined }) {
  const { invited, answered, isAnonymous, states } = table
  const { counts } = text
  return (
    <nav className="counts" aria-label={counts.label}>
      <Count total={invited} name={counts.invited(invited)} isCurrent={!current} to="?" />
      {answered === undefined ? (
        <div>
          <b className="counts__untold">{counts.untold}</b>
          <span>{counts.whyUntold}</span>
        </div>
      ) : (
        <Count
          total={answered}
          part={answered / invited}
          name={counts.answered(answered)}
          isCurrent={current === 'answered'}
          to={isAnonymous ? undefined : writeInviteeView({ state: 'answered' })}
        />
      )}
      {inviteeStates.map((state) => {
        // In an anonymous one, all that are not in another state are «sent», and that says nothing.
        if (state === 'answered' || state === 'sent') return null
        const total = states[state]
        if (!total && current !== state) return null
        return (
          <Count
            key={state}
            total={total ?? 0}
            name={counts[state](total ?? 0)}
            isCurrent={current === state}
            to={writeInviteeView({ state })}
          />
        )
      })}
    </nav>
  )
}

interface CountProps {
  total: number
  /** Of all of them. */
  part?: number
  name: string
  isCurrent: boolean
  /** Nothing if who they are is not said. */
  to: string | undefined
}

function Count({ total, part, name, isCurrent, to }: CountProps) {
  const inside = (
    <>
      <b>
        {total.toLocaleString('es-ES')}
        {part !== undefined && total > 0 && (
          <>
            {' '}
            <small>{part.toLocaleString('es-ES', { style: 'percent' })}</small>
          </>
        )}
      </b>
      <span>{name}</span>
    </>
  )
  if (to === undefined) return <div>{inside}</div>
  return (
    <Link to={to} aria-current={isCurrent || undefined}>
      {inside}
    </Link>
  )
}

function Head({ isAnonymous }: { isAnonymous: boolean }) {
  const { columns } = text
  const names = isAnonymous
    ? [columns.email, columns.invitation, columns.sentAt]
    : [columns.email, columns.state, columns.invitation, columns.reminder]
  return (
    <thead role="rowgroup">
      <tr role="row">
        {names.map((name) => (
          <th key={name} role="columnheader" scope="col">
            {name}
          </th>
        ))}
        <th role="columnheader" scope="col">
          <span className="visually-hidden">{columns.actions}</span>
        </th>
      </tr>
    </thead>
  )
}

const looks: Record<InviteeState, { icon: IconName; kind: string }> = {
  answered: { icon: 'form-open', kind: 'open' },
  unanswered: { icon: 'clock', kind: 'waiting' },
  sent: { icon: 'check', kind: 'open' },
  waiting: { icon: 'draft', kind: 'waiting' },
  failed: { icon: 'alert', kind: 'failed' },
  opted_out: { icon: 'mail-off', kind: 'closed' },
}

interface RowProps {
  invitee: Invitee
  isAnonymous: boolean
  onAgain: () => void
  onRemove: () => void
}

function Row({ invitee, isAnonymous, onAgain, onRemove }: RowProps) {
  const { email, state, failure, invitedAt, remindedAt } = invitee
  const { icon, kind } = looks[state]
  return (
    <tr role="row">
      <th role="rowheader" scope="row">
        {email}
      </th>
      <td role="cell">
        <span className={`state state--${kind}`}>
          <Icon name={icon} />
          {text.states[state]}
        </span>
        {failure && <span className="forms__reason">{text.failures[failure]}</span>}
      </td>
      <When name={text.columns.invitation} date={invitedAt} />
      {!isAnonymous && <When name={text.columns.reminder} date={remindedAt} />}
      <td role="cell" className="forms__actions">
        {state === 'failed' && (
          <button type="button" className="link-button" onClick={onAgain}>
            {text.again}
            <span className="visually-hidden"> {text.with(email)}</span>
          </button>
        )}
        {state !== 'opted_out' && (
          <button type="button" className="link-button forms__out" onClick={onRemove}>
            {messages.members.remove}
            <span className="visually-hidden"> {text.who(email)}</span>
          </button>
        )}
      </td>
    </tr>
  )
}

const When = ({ name, date }: { name: string; date: string | undefined }) => (
  <td role="cell" className="forms__last">
    {date && (
      <>
        <span className="forms__unit">{name}: </span>
        <time dateTime={date}>{shortDate(new Date(date))}</time>
      </>
    )}
  </td>
)
