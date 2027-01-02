import {
  canEdit,
  type Member,
  type MemberList,
  type MemberRole,
  type Part,
  seesSubmissions,
} from '@kaduforms/api'
import { useState } from 'react'
import { useLoaderData } from 'react-router'
import { addMember, cancelHandover, changeMember, removeMember } from '../api.ts'
import { OptionText } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { AddMember, RoleField, rolesWith } from './add-member.tsx'
import { useManagedForm } from './form-layout.tsx'
import { LinkToEnter } from './link-to-enter.tsx'
import { isGroup, nameOf, waysOf } from './member-names.ts'
import { NoticeLine, useNotice } from './notice-line.tsx'
import { IsForEveryone, OpenToEveryone } from './open-to-everyone.tsx'
import { Owner } from './owner.tsx'
import { PartDialog, PartNote } from './part-dialog.tsx'

const text = messages.members

/** Who can enter in a form, and what each one can do with it. Its owner decides it, and the others see it. */
export function Members() {
  const institution = useInstitution()
  const { slug, title, role, notified } = useManagedForm()
  const [list, setList] = useState(useLoaderData<MemberList>())
  const { members, groups, everyone, link, questions, handover } = list
  const [notice, setNotice] = useNotice()
  /** Of whom it is being chosen which submissions it sees. */
  const [sharingOut, setSharingOut] = useState<Member>()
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
    const next = await addMember(slug, {
      ...who,
      role: member.role as MemberRole,
      ...(member.part && { part: member.part }),
    })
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
  const give = async (member: Member, chosen: MemberRole, part?: Part) => {
    setList(await changeMember(slug, member.id, { role: chosen, ...(part && { part }) }))
    setNotice({ text: text.changed(nameOf(member), text.roles.can[chosen]) })
  }
  const change = (member: Member, chosen: MemberRole) =>
    chosen === 'partial' ? setSharingOut(member) : void orFail(() => give(member, chosen))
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
  const stopAsking = () =>
    orFail(async () => {
      await cancelHandover(slug)
      const { handover: _asked, ...others } = list
      setList(others)
      setNotice({ text: text.handover.cancelled })
    })
  const { editor, viewer, partial, summary } = text.explained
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
                        roles={rolesWith(questions, member.role)}
                        onChange={(chosen) => change(member, chosen)}
                      />
                    </div>
                  ) : (
                    <p className="member__can member__note">{roleOf(member)}</p>
                  )}
                  {member.part && (
                    <PartNote
                      questions={questions}
                      part={member.part}
                      seesAll={everyone !== undefined}
                      whom={text.parts.whose(nameOf(member))}
                      onChange={isOwner ? () => setSharingOut(member) : undefined}
                    />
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
                questions={questions}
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
            {(questions.length > 0 || members.some(({ part }) => part)) && (
              <>
                <strong>{partial[0]}</strong>
                {partial[1]}
              </>
            )}
            <strong>{summary[0]}</strong>
            {summary[1]}
          </p>
          {(sendsEmail || canEdit(role)) && (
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
          <Owner members={members} everyone={everyone} handover={handover} onCancel={stopAsking} />
        </div>
      </div>
      {sharingOut && (
        <PartDialog
          title={(isGroup(sharingOut) ? text.parts.askGroup : text.parts.ask)(nameOf(sharingOut))}
          action={text.parts.save}
          questions={questions}
          part={sharingOut.part}
          onSave={async (part) => {
            await give(sharingOut, 'partial', part)
            setSharingOut(undefined)
          }}
          onClose={() => setSharingOut(undefined)}
        />
      )}
    </main>
  )
}

function roleOf(member: Member) {
  const { role, isYou } = member
  const { yours, theirs, ofGroup, seen } = text.roles
  if (role !== 'owner') return seen[role]
  return isGroup(member) ? ofGroup[isYou ? 'yours' : 'theirs'] : isYou ? yours : theirs
}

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
  const isExplained = !isGroup(member) && seesSubmissions(member.role) && (isOwner || isYou)
  return (
    <p className="member__note member__notice">
      {isExplained && (name === undefined ? text.notifyWhen : text.notChecked[isYou ? 'you' : 'other'])}
    </p>
  )
}
