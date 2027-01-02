import type { Allowed, Allowlist as List, NewAllowed } from '@kaduforms/api'
import { readEmails, simplified } from '@kaduforms/core'
import { type FormEvent, type ReactNode, useState } from 'react'
import { useRevalidator } from 'react-router'
import { type Notice, NoticeLine } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.settings.allowlist
/** The ones that are seen without asking for the rest, and the ones that can be added at once. */
const firstOnes = 10
const mostAtOnce = 2000

const nameOf = ({ name, email }: Allowed) => name ?? email!
const isGroup = ({ email }: Allowed) => email === undefined

interface Props {
  list: List
  /** What is said of it while there is nobody. */
  empty: string
  /** They return it as it is then. */
  onAdd: (added: NewAllowed) => Promise<Pick<List, 'allowed'>>
  onRemove: (id: string) => Promise<unknown>
}

/** Some people and some groups: who can answer a form that is not for everybody, or put its forms in a section. */
export function Allowlist({ list: { allowed, groups }, empty, onAdd, onRemove }: Props) {
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useState<Notice>()
  const [sought, setSought] = useState('')
  const [isWhole, setIsWhole] = useState(false)

  /** It returns how many there are now that were not there. */
  const add = async (added: NewAllowed) => {
    const next = await onAdd(added)
    await revalidate()
    return next.allowed.length - allowed.length
  }
  const orFail = async (action: () => Promise<void>) => {
    try {
      await action()
    } catch {
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  const remove = (gone: Allowed) =>
    orFail(async () => {
      await onRemove(gone.id)
      await revalidate()
      const undo = () =>
        orFail(async () => {
          await add(isGroup(gone) ? { group: gone.name! } : { emails: [gone.email!] })
          setNotice(undefined)
        })
      setNotice({ text: text.removed(nameOf(gone)), undo })
    })

  const found = allowed.filter(({ name = '', email = '' }) =>
    simplified(`${name} ${email}`).includes(simplified(sought.trim())),
  )
  const shown = isWhole ? found : found.slice(0, firstOnes)
  const total = allowed.filter(isGroup).length
  return (
    <div className="allowed">
      <div className="allowed__head">
        <h4 id="allowed">
          {text.title} <span className="toolbar__count">{text.count(total, allowed.length - total)}</span>
        </h4>
        {allowed.length > firstOnes && (
          <div className="search">
            <Icon name="search" />
            <input
              className="input"
              type="search"
              aria-label={text.search}
              placeholder={text.search}
              value={sought}
              onChange={({ target }) => setSought(target.value)}
            />
          </div>
        )}
      </div>
      <NoticeLine notice={notice} />
      {allowed.length === 0 && <p className="allowed__more">{empty}</p>}
      <p className="visually-hidden" role="status">
        {sought.trim() && text.found(found.length)}
      </p>
      {allowed.length > 0 && found.length === 0 && <p className="allowed__more">{text.nobody}</p>}
      <ul className="members" aria-labelledby="allowed">
        {shown.map((one) => (
          <li key={one.id} className="member">
            <div className="member__who">
              <p className="member__name">{nameOf(one)}</p>
              <p className="member__mail">{detailOf(one)}</p>
            </div>
            <button type="button" className="link-button member__last" onClick={() => void remove(one)}>
              {messages.members.remove}
              <span className="visually-hidden">{messages.members.whom(nameOf(one))}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length < found.length && (
        <p className="allowed__more">
          <button type="button" className="link-button" onClick={() => setIsWhole(true)}>
            {text.rest(found.length - shown.length)}
          </button>
        </p>
      )}
      <div className="add">
        <AddPeople onAdd={add} onDone={setNotice} />
        <AddGroup groups={groups} onAdd={add} onDone={setNotice} />
      </div>
    </div>
  )
}

function detailOf({ name, email, hasEntered }: Allowed) {
  if (email === undefined) return hasEntered ? text.group : text.unknownGroup
  return name === undefined ? messages.members.invited : email
}

interface AddProps {
  onAdd: (added: NewAllowed) => Promise<number>
  onDone: (notice: Notice | undefined) => void
}

function AddPeople(props: AddProps) {
  const read = (value: string) => {
    const { emails, wrong } = readEmails(value)
    if (wrong.length > 0) return { problem: text.people.wrong(wrong.map(({ written }) => written)) }
    if (emails.length === 0) return { problem: messages.members.notAnEmail }
    if (emails.length > mostAtOnce) return { problem: text.people.tooMany(emails.length, mostAtOnce) }
    return { added: { emails } }
  }
  return (
    <AddForm id="add-people" texts={text.people} read={read} {...props}>
      {(described) => <textarea rows={1} {...described} />}
    </AddForm>
  )
}

function AddGroup({ groups, ...props }: AddProps & { groups: string[] }) {
  const read = (value: string) => {
    const group = value.trim()
    return group ? { added: { group } } : { problem: text.groups.missing }
  }
  return (
    <AddForm id="add-group" texts={text.groups} read={read} {...props}>
      {(described) => (
        <>
          <input type="text" maxLength={200} list="groups" {...described} />
          <datalist id="groups">
            {groups.map((group) => (
              <option key={group}>{group}</option>
            ))}
          </datalist>
        </>
      )}
    </AddForm>
  )
}

interface AddFormProps extends AddProps {
  id: string
  texts: { label: string; help: string; added: (total: number) => string }
  /** What is written, or what is wrong with it. */
  read: (value: string) => { added: NewAllowed } | { problem: string }
  /** The field, with what is said of it. */
  children: (described: object) => ReactNode
}

function AddForm({ id, texts, read, onAdd, onDone, children }: AddFormProps) {
  const [problem, setProblem] = useState<string>()
  const [isAdding, setIsAdding] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isAdding) return
    const field = event.currentTarget.elements.namedItem(id) as HTMLInputElement | HTMLTextAreaElement
    const written = field.value
    const result = read(written)
    onDone(undefined)
    setProblem('problem' in result ? result.problem : undefined)
    if ('problem' in result) return field.focus()
    setIsAdding(true)
    try {
      const total = await onAdd(result.added)
      // Somebody may be already writing the next one.
      if (field.value === written) field.value = ''
      onDone({ text: texts.added(total) })
    } catch {
      setProblem(text.failed)
      field.focus()
    } finally {
      setIsAdding(false)
    }
  }
  return (
    <form className="prop" noValidate onSubmit={(event) => void submit(event)}>
      <label className="question__label" htmlFor={id}>
        {texts.label}
      </label>
      <div className="add__line">
        {children({
          id,
          className: 'input',
          autoComplete: 'off',
          'aria-invalid': problem ? true : undefined,
          'aria-describedby': `${id}-help${problem ? ` ${id}-problem` : ''}`,
        })}
        <button type="submit" className="button button--primary" aria-disabled={isAdding || undefined}>
          {messages.members.add}
        </button>
      </div>
      {problem && (
        <p className="question__error" id={`${id}-problem`}>
          <Icon name="alert" />
          <span>
            <span className="visually-hidden">{messages.fill.error}</span> {problem}
          </span>
        </p>
      )}
      <p className="prop__help" id={`${id}-help`}>
        {texts.help}
      </p>
    </form>
  )
}
