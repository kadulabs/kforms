import type { GivenRole, Member, MemberList, Remaining } from '@kforms/api'
import { useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { addMember, changeMember, leaveForm, removeMember } from '../api.ts'
import { OptionText } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { AddMember, RoleField } from './add-member.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { LinkToEnter } from './link-to-enter.tsx'
import { type Notice, NoticeLine, sayNext } from './notice-line.tsx'
import { IsForEveryone, OpenToEveryone } from './open-to-everyone.tsx'

const text = messages.members

/** Somebody that has not entered yet has no name. */
const nameOf = ({ name, email }: Member) => name ?? email!
const isGroup = ({ email }: Member) => email === undefined

/** Who can enter in a form, and what each one can do with it. Its owner decides it, and the others see it. */
export function Members() {
  const institution = useInstitution()
  const { slug, title, role, notified } = useManagedForm()
  const [list, setList] = useState(useLoaderData<MemberList>())
  const { members, groups, everyone, link } = list
  const [notice, setNotice] = useState<Notice>()
  const isOwner = role === 'owner'
  // Who can only see the submissions does not know it.
  const sendsEmail = notified !== undefined || members.some(({ isNotified }) => isNotified !== undefined)

  const orFail = async (action: () => Promise<void>) => {
    try {
      await action()
    } catch {
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  const add = async (member: Member) => {
    const who = isGroup(member) ? { group: member.name! } : { email: member.email! }
    const next = await addMember(slug, { ...who, role: member.role as GivenRole })
    setList(next)
    return next.members.find((other) =>
      isGroup(member)
        ? isGroup(other) && other.name === member.name
        : other.email?.toLowerCase() === member.email!.toLowerCase(),
    )
  }
  const notify = (member: Member, isNotified: boolean) =>
    orFail(async () => {
      setList(await changeMember(slug, member.id, { isNotified }))
      setNotice(undefined)
    })
  const change = (member: Member, chosen: GivenRole) =>
    orFail(async () => {
      setList(await changeMember(slug, member.id, { role: chosen }))
      setNotice({ text: text.changed(nameOf(member), text.roles.can[chosen]) })
    })
  const remove = (member: Member) =>
    orFail(async () => {
      const left = await removeMember(slug, member.id)
      setList({
        ...list,
        members: members.filter(({ id }) => id !== member.id),
        groups: isGroup(member) ? [...groups, member.name!].toSorted() : groups,
      })
      const undo = () =>
        orFail(async () => {
          const again = await add(member)
          if (member.isNotified && again) setList(await changeMember(slug, again.id, { isNotified: true }))
          setNotice(undefined)
        })
      const who = nameOf(member)
      const ways = waysOf(left)
      const said = () => {
        if (isGroup(member)) return text.removedGroup(who)
        if (ways.length > 0) return text.stillIn(who, ways)
        return member.isByLink && link ? text.removedByLink(who) : text.removed(who)
      }
      setNotice({ text: said(), undo })
    })
  const { editor, viewer } = text.explained
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <div className="sharing__intro">
        <h2 className="toolbar__title">{text.title}</h2>
        <p className="page__text">{text.detail[isOwner ? 'owner' : 'others']}</p>
      </div>
      <NoticeLine notice={notice} />
      <div className="team">
        <div>
          <section className="block block--short" aria-labelledby="members">
            <h3 className="block__title" id="members">
              {text.who} <span className="toolbar__count">{members.length}</span>
            </h3>
            <ul className="members members--team" aria-labelledby="members">
              {members.map((member) => (
                <li key={member.id} className="member">
                  <Who member={member} />
                  {isOwner && member.role !== 'owner' ? (
                    <div className="member__can">
                      <RoleField
                        label={text.roles.of(nameOf(member))}
                        role={member.role}
                        onChange={(chosen) => void change(member, chosen)}
                      />
                    </div>
                  ) : (
                    <p className="member__can member__note">{roleOf(member)}</p>
                  )}
                  {sendsEmail && (
                    <Notify
                      member={member}
                      isOwner={isOwner}
                      onChange={(chosen) => void notify(member, chosen)}
                    />
                  )}
                  {isOwner && member.role !== 'owner' && (
                    <button
                      type="button"
                      className="link-button member__last"
                      onClick={() => void remove(member)}
                    >
                      {text.remove}
                      <span className="visually-hidden">{text.whom(nameOf(member))}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {isOwner && (
              <AddMember
                members={members}
                groups={groups}
                sendsEmail={sendsEmail}
                onAdd={add}
                onDone={setNotice}
              />
            )}
          </section>
          <p className="list-note">
            <strong>{editor[0]}</strong>
            {editor[1]}
            <strong>{viewer[0]}</strong>
            {viewer[1]}
          </p>
          {(sendsEmail || role !== 'viewer') && (
            <p className="list-note">{sendsEmail ? text.notices : text.noEmail}</p>
          )}
        </div>
        <div className="settings__side sharing">
          {isOwner ? (
            <>
              <OpenToEveryone role={everyone} onChange={setList} />
              <LinkToEnter link={link} members={members} onChange={setList} />
            </>
          ) : (
            everyone && <IsForEveryone role={everyone} />
          )}
          <Owner members={members} everyone={everyone} />
        </div>
      </div>
    </main>
  )
}

function roleOf({ role, isYou }: Member) {
  const { yours, theirs, seen } = text.roles
  if (role === 'owner') return isYou ? yours : theirs
  return seen[role]
}

/** How somebody that is no longer in the list still can enter. */
const waysOf = ({ groups, isForEveryone }: Remaining) => [
  ...groups,
  ...(isForEveryone ? [text.everyoneIsIn] : []),
]

function detailOf({ name, email, people = 0, isByLink }: Member) {
  if (email === undefined) return text.group(people)
  if (name === undefined) return text.invited
  return isByLink ? text.byLink(email) : email
}

function Who({ member }: { member: Member }) {
  return (
    <div className="member__who">
      <p className="member__name">
        {isGroup(member) && <Icon name="group" />}
        <span>{nameOf(member)}</span>
      </p>
      <p className="member__mail">{detailOf(member)}</p>
    </div>
  )
}

interface NotifyProps {
  member: Member
  isOwner: boolean
  onChange: (isNotified: boolean) => void
}

/** Whether it receives an email with each submission, or why it cannot. Each one decides for itself, and the owner for everybody. */
function Notify({ member, isOwner, onChange }: NotifyProps) {
  const { name, isYou, isNotified } = member
  if (isNotified !== undefined)
    return (
      <label className="option member__notice">
        <input
          className="option__mark"
          type="checkbox"
          checked={isNotified}
          onChange={({ target }) => onChange(target.checked)}
        />
        <OptionText name={text.notify} />
        <span className="visually-hidden">{isYou ? text.you : text.whom(nameOf(member))}</span>
      </label>
    )
  const isExplained = !isGroup(member) && (isOwner || isYou)
  return (
    <p className="member__note member__notice">
      {isExplained && (name === undefined ? text.notifyWhen : text.notChecked[isYou ? 'you' : 'other'])}
    </p>
  )
}

interface OwnerProps {
  members: Member[]
  /** What whoever signs in can do. */
  everyone: GivenRole | undefined
}

/** Whose it is, and what only it can do. For the others, how to leave it. */
function Owner({ members, everyone }: OwnerProps) {
  const { role, title, owner, ownerEmail } = useManagedForm()
  const { yours, is, theirs, write } = text.owner
  return (
    <section className="block block--short" aria-labelledby="owner">
      <h3 className="block__title" id="owner">
        {text.owner.title}
      </h3>
      <div className="sharing__part">
        {role === 'owner' ? (
          <p className="sharing__text">{yours}</p>
        ) : (
          <>
            <p className="sharing__text">
              {is}
              <strong>{owner}</strong>
              {theirs}{' '}
              {ownerEmail && (
                <>
                  {write[0]}
                  <a href={mailTo(ownerEmail, title)}>{write[1]}</a>
                  {write[2]}
                </>
              )}
            </p>
            <Leave members={members} everyone={everyone} />
          </>
        )}
      </div>
    </section>
  )
}

/** To write to whose a form is, about it. */
export const mailTo = (email: string, title: string) =>
  `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(title.trim() || messages.myForms.untitled)}`

/** Who is only in a group cannot: it is not in the list. If it is for everybody, what is left is its place among its own forms. */
function Leave({ members, everyone }: OwnerProps) {
  const { slug, title: written, role } = useManagedForm()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const { leave } = text
  const title = written.trim() || messages.myForms.untitled
  const own = members.find((member) => member.isYou && !isGroup(member))
  const groups = members.filter((member) => member.isYou && isGroup(member)).map(nameOf)
  if (!own && groups.length > 0) return <p className="prop__help">{leave.byGroup(groups)}</p>
  const detail = everyone ? leave.isForEveryone : leave.detail
  // Who edits it because it is in the list can be left only seeing it.
  const isLess = role === 'editor' && everyone === 'viewer'
  const after = isLess ? leave.onlySeen : leave.sameAsNow
  const confirm = async () => {
    const ways = waysOf(await leaveForm(slug))
    sayNext({ text: own && ways.length > 0 ? leave.stillIn(title, ways) : leave.done(title) })
    await navigate('/manage', { replace: true })
  }
  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => setIsAsking(true)}>
        {leave.action}
      </button>
      <p className="prop__help">{detail}</p>
      {isAsking && (
        <Confirm
          title={leave.ask(title)}
          detail={everyone ? after : `${leave.what[role as GivenRole]} ${detail}`}
          action={leave.confirm}
          startsAtCancel
          onConfirm={confirm}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
