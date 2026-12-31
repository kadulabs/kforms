import type { GivenRole, Member, MemberList } from '@kforms/api'
import { useState } from 'react'
import { useLoaderData, useNavigate } from 'react-router'
import { addMember, changeMember, removeMember } from '../api.ts'
import { OptionText } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { AddMember, RoleField } from './add-member.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { type Notice, NoticeLine, sayNext } from './notice-line.tsx'

const text = messages.members

/** Somebody that has not entered yet has no name. */
const nameOf = ({ name, email }: Member) => name ?? email!
const isGroup = ({ email }: Member) => email === undefined

/** Who can enter in a form, and what each one can do with it. Its owner decides it, and the others see it. */
export function Members() {
  const institution = useInstitution()
  const { slug, title, role, notified } = useManagedForm()
  const [{ members, groups }, setList] = useState(useLoaderData<MemberList>())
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
      const said = isGroup(member)
        ? text.removedGroup(who)
        : left.groups.length > 0
          ? text.stillIn(who, left.groups)
          : text.removed(who)
      setNotice({ text: said, undo })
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
        <Owner members={members} />
      </div>
    </main>
  )
}

function roleOf({ role, isYou }: Member) {
  const { yours, theirs, seen } = text.roles
  if (role === 'owner') return isYou ? yours : theirs
  return seen[role]
}

function Who({ member }: { member: Member }) {
  const { name, email, people = 0 } = member
  return (
    <div className="member__who">
      <p className="member__name">
        {isGroup(member) && <Icon name="group" />}
        <span>{nameOf(member)}</span>
      </p>
      <p className="member__mail">
        {isGroup(member) ? text.group(people) : name === undefined ? text.invited : email}
      </p>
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

/** Whose it is, and what only it can do. For the others, how to leave it. */
function Owner({ members }: { members: Member[] }) {
  const { role, title, owner, ownerEmail } = useManagedForm()
  const { yours, is, theirs, write } = text.owner
  return (
    <section className="block block--short sharing" aria-labelledby="owner">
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
            <Leave members={members} />
          </>
        )}
      </div>
    </section>
  )
}

/** To write to whose a form is, about it. */
export const mailTo = (email: string, title: string) =>
  `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(title.trim() || messages.myForms.untitled)}`

/** Who is only in a group cannot: it is not in the list. */
function Leave({ members }: { members: Member[] }) {
  const { slug, title: written, role } = useManagedForm()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const { leave } = text
  const title = written.trim() || messages.myForms.untitled
  const own = members.find((member) => member.isYou && !isGroup(member))
  const groups = members.filter((member) => member.isYou && isGroup(member)).map(nameOf)
  if (!own) return <p className="prop__help">{leave.byGroup(groups)}</p>
  const confirm = async () => {
    const left = await removeMember(slug, own.id)
    sayNext({
      text: left.groups.length > 0 ? leave.stillIn(title, left.groups) : leave.done(title),
    })
    await navigate('/manage', { replace: true })
  }
  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => setIsAsking(true)}>
        {leave.action}
      </button>
      <p className="prop__help">{leave.detail}</p>
      {isAsking && (
        <Confirm
          title={leave.ask(title)}
          detail={`${leave.what[role as GivenRole]} ${leave.detail}`}
          action={leave.confirm}
          startsAtCancel
          onConfirm={confirm}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
