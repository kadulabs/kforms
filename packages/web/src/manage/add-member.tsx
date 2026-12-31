import type { GivenRole, Member } from '@kforms/api'
import { readEmail } from '@kforms/core'
import { type FormEvent, useRef, useState } from 'react'
import { statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { simplified } from '../simplified.ts'
import type { Notice } from './notice-line.tsx'

const text = messages.members

interface RoleFieldProps {
  label: string
  role: GivenRole
  onChange: (role: GivenRole) => void
}

/** What somebody can do with a form. */
export const RoleField = ({ label, role, onChange }: RoleFieldProps) => (
  <select
    className="input"
    aria-label={label}
    value={role}
    onChange={({ target }) => onChange(target.value as GivenRole)}
  >
    <option value="viewer">{text.roles.given.viewer}</option>
    <option value="editor">{text.roles.given.editor}</option>
  </select>
)

interface Props {
  members: Member[]
  /** The ones that are known. Others can also be written. */
  groups: string[]
  sendsEmail: boolean
  onAdd: (member: Member) => Promise<Member | undefined>
  onDone: (notice: Notice | undefined) => void
}

type New = Pick<Member, 'name' | 'email'>

/** What is written: if it has an at sign it wants to be an address, and if not it is the name of a group. */
function readNew(written: string, groups: string[]): New | string {
  const wanted = written.trim()
  if (!wanted) return text.new.missing
  if (!wanted.includes('@'))
    return { name: groups.find((group) => simplified(group) === simplified(wanted)) ?? wanted }
  const email = readEmail(wanted)
  return email ? { email } : text.notAnEmail
}

/** Somebody by its address, or all the people of a group by its name. */
export function AddMember({ members, groups, sendsEmail, onAdd, onDone }: Props) {
  const field = useRef<HTMLInputElement>(null)
  const [role, setRole] = useState<GivenRole>('viewer')
  const [problem, setProblem] = useState<string>()
  const [isAdding, setIsAdding] = useState(false)
  const known = [...groups, ...members.flatMap(({ name, email }) => (email === undefined ? [name!] : []))]

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isAdding) return
    const written = field.current!.value
    const read = readNew(written, known)
    const already = typeof read === 'string' ? undefined : members.find((member) => isSame(member, read))
    const wrong =
      typeof read === 'string'
        ? read
        : already?.role === 'owner'
          ? text.isYours(already.email === undefined)
          : already?.role === role
            ? text.alreadyThere(already.name ?? already.email!)
            : undefined
    setProblem(wrong)
    onDone(undefined)
    if (wrong || typeof read === 'string') return field.current!.focus()
    setIsAdding(true)
    try {
      const added = await onAdd({ id: '', isYou: false, ...read, role })
      // Somebody may be already writing the next one.
      if (field.current!.value === written) field.current!.value = ''
      if (added) onDone({ text: saidOf(added, already !== undefined, role, sendsEmail) })
    } catch (error) {
      setProblem(statusOf(error) === 409 ? text.new.tooMany : text.failed)
      field.current!.focus()
    } finally {
      setIsAdding(false)
    }
  }
  return (
    <form className="add" noValidate onSubmit={(event) => void submit(event)}>
      <label className="question__label" htmlFor="new-member">
        {text.new.label}
      </label>
      <div className="add__line team__add">
        <input
          ref={field}
          className="input"
          id="new-member"
          type="text"
          list="groups"
          maxLength={254}
          autoComplete="off"
          autoCapitalize="none"
          aria-invalid={problem ? true : undefined}
          aria-describedby={`new-member-help${problem ? ' new-member-problem' : ''}`}
        />
        <datalist id="groups">
          {groups.map((group) => (
            <option key={group}>{group}</option>
          ))}
        </datalist>
        <RoleField label={text.roles.ofNew} role={role} onChange={setRole} />
        <button type="submit" className="button button--primary" aria-disabled={isAdding || undefined}>
          {text.add}
        </button>
      </div>
      {problem && (
        <p className="question__error" id="new-member-problem">
          <Icon name="alert" />
          <span>
            <span className="visually-hidden">{messages.fill.error}</span> {problem}
          </span>
        </p>
      )}
      <p className="prop__help" id="new-member-help">
        {text.new.help} {sendsEmail ? text.new.told : text.new.notTold}
      </p>
    </form>
  )
}

const isSame = ({ name, email }: Member, wanted: New) =>
  wanted.email === undefined
    ? email === undefined && name === wanted.name
    : email?.toLowerCase() === wanted.email.toLowerCase()

function saidOf({ name, email, people }: Member, wasThere: boolean, role: GivenRole, isTold: boolean) {
  const can = text.roles.can[role]
  const who = name ?? email!
  if (wasThere) return text.changed(email === undefined ? `«${who}»` : who, can)
  if (email === undefined) return people === 0 ? text.unknownGroup(who) : text.addedGroup(who, can)
  return (name === undefined ? text.invitedNow : text.added)(who, can, isTold)
}
