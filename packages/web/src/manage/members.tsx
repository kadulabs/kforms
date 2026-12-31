import type { Member, MemberList } from '@kforms/api'
import { readEmail } from '@kforms/core'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useLoaderData } from 'react-router'
import { addMember, changeMember, removeMember } from '../api.ts'
import { OptionText } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.members
const headingId = 'members'
const nameOf = ({ name, email }: Member) => name ?? email

/** What has just happened, and how to undo it. */
interface Notice {
  text: string
  undo?: () => Promise<void>
  isProblem?: boolean
}

/** Who can see the submissions of a form. Only who created it arrives here. */
export function Members() {
  const institution = useInstitution()
  const { slug, title, notified } = useManagedForm()
  const loaded = useLoaderData<MemberList>()
  const [members, setMembers] = useState(loaded.members)
  const [notice, setNotice] = useState<Notice>()
  const sendsEmail = notified !== undefined

  const add = async (email: string) => {
    const next = (await addMember(slug, email)).members
    setMembers(next)
    return next.find((member) => member.email.toLowerCase() === email.toLowerCase())
  }
  const choose = async ({ id }: Member, isNotified: boolean) =>
    setMembers((await changeMember(slug, id, { isNotified })).members)
  const notify = async (member: Member, isNotified: boolean) => {
    setNotice(undefined)
    try {
      await choose(member, isNotified)
    } catch {
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  const remove = async (member: Member) => {
    try {
      setMembers((await removeMember(slug, member.id)).members)
      const undo = async () => {
        try {
          const again = await add(member.email)
          if (member.isNotified && again) await choose(again, true)
          setNotice(undefined)
        } catch {
          setNotice({ text: text.failed, isProblem: true })
        }
      }
      setNotice({ text: text.removed(nameOf(member)), undo })
    } catch {
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  return (
    <main className="page page--narrow">
      <title>{`${messages.managedForm.members} · ${title} · ${institution}`}</title>
      <h2 className="toolbar__title" id={headingId}>
        {text.title}
      </h2>
      <p className="page__text">{text.detail}</p>
      <p className="page__text">{sendsEmail ? text.notices : text.noEmail}</p>
      <NoticeLine notice={notice} />
      <div className="block block--short">
        <ul className="members" aria-labelledby={headingId}>
          {members.map((member) => (
            <li key={member.id} className="member">
              <div className="member__who">
                <p className="member__name">{nameOf(member)}</p>
                <p className="member__mail">{member.role === 'invited' ? text.invited : member.email}</p>
              </div>
              {sendsEmail && <Notify member={member} onChange={(chosen) => void notify(member, chosen)} />}
              {member.role === 'owner' ? (
                <p className="member__note member__last">{text.owner}</p>
              ) : (
                <button
                  type="button"
                  className="link-button member__last"
                  onClick={() => void remove(member)}
                >
                  {text.remove}
                  <span className="visually-hidden">{text.who(nameOf(member))}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
        <AddMember members={members} onAdd={add} onDone={setNotice} />
      </div>
    </main>
  )
}

interface NotifyProps {
  member: Member
  onChange: (isNotified: boolean) => void
}

/** Whether it receives an email with each submission, or why it cannot. */
function Notify({ member, onChange }: NotifyProps) {
  const { role, isNotified } = member
  if (isNotified === undefined)
    return (
      <p className="member__note member__notice">
        {role === 'invited' ? text.notifyWhen : text.notChecked[role === 'owner' ? 'you' : 'other']}
      </p>
    )
  return (
    <label className="option member__notice">
      <input
        className="option__mark"
        type="checkbox"
        checked={isNotified}
        onChange={({ target }) => onChange(target.checked)}
      />
      <OptionText name={text.notify} />
      <span className="visually-hidden">{text.who(nameOf(member))}</span>
    </label>
  )
}

/** It takes the focus, because what was pressed may no longer be there. */
function NoticeLine({ notice }: { notice: Notice | undefined }) {
  const line = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (notice) line.current?.focus()
  }, [notice])
  if (!notice) return null
  return (
    <div
      className={`notice ${notice.isProblem ? 'notice--problem' : ''}`}
      role="group"
      aria-labelledby="member-notice"
      tabIndex={-1}
      ref={line}
    >
      <p id="member-notice">{notice.text}</p>
      {notice.undo && (
        <button type="button" className="link-button" onClick={() => void notice.undo!()}>
          {text.undo}
        </button>
      )}
    </div>
  )
}

interface AddMemberProps {
  members: Member[]
  onAdd: (email: string) => Promise<Member | undefined>
  onDone: (notice: Notice | undefined) => void
}

function AddMember({ members, onAdd, onDone }: AddMemberProps) {
  const field = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string>()
  const [isAdding, setIsAdding] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isAdding) return
    const email = readEmail(field.current!.value)
    const already = members.find((member) => member.email.toLowerCase() === email?.toLowerCase())
    const wrong = !email ? text.notAnEmail : already && text.alreadyThere(nameOf(already))
    setProblem(wrong)
    onDone(undefined)
    if (wrong || !email) return field.current!.focus()
    setIsAdding(true)
    try {
      const added = await onAdd(email)
      field.current!.value = ''
      if (added) onDone({ text: (added.role === 'invited' ? text.invitedNow : text.added)(nameOf(added)) })
    } catch {
      setProblem(text.failed)
      field.current!.focus()
    } finally {
      setIsAdding(false)
    }
  }
  return (
    <form className="add" noValidate onSubmit={(event) => void submit(event)}>
      <label className="question__label" htmlFor="member-email">
        {text.email}
      </label>
      <div className="add__line">
        <input
          ref={field}
          className="input"
          id="member-email"
          type="email"
          autoComplete="off"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? 'member-problem' : undefined}
        />
        <button type="submit" className="button button--primary" aria-disabled={isAdding || undefined}>
          {text.add}
        </button>
      </div>
      {problem && (
        <p className="question__error" id="member-problem">
          <Icon name="alert" />
          <span>
            <span className="visually-hidden">{messages.fill.error}</span> {problem}
          </span>
        </p>
      )}
    </form>
  )
}
