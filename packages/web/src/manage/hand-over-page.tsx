import type { GivenRole, HandoverChoices } from '@kforms/api'
import { readEmail } from '@kforms/core'
import { type FormEvent, useId, useRef, useState } from 'react'
import { Link, useLoaderData, useNavigate } from 'react-router'
import { handOver, statusOf } from '../api.ts'
import { OptionText } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { simplified } from '../simplified.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { usePerson } from './layout.tsx'
import { sayNext } from './notice-line.tsx'

const text = messages.handOver

/** What whose it was can do then. */
type After = GivenRole | 'nothing'
const afters: After[] = ['editor', 'viewer', 'nothing']

type Group = HandoverChoices['groups'][number]

/** To give a form to another person or to a group. Until it is accepted, it is still whose it was. */
export function HandOverPage() {
  const institution = useInstitution()
  const { slug, title, owner, isOfGroup, notified } = useManagedForm()
  const { groups, contact } = useLoaderData<HandoverChoices>()
  const { email: ownEmail } = usePerson()
  const navigate = useNavigate()
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const [written, setWritten] = useState('')
  const [after, setAfter] = useState<After>('editor')
  const [problem, setProblem] = useState<string>()
  const [status, setStatus] = useState<'asking' | 'confirming'>()
  const from = isOfGroup ? owner : undefined
  const wanted = written.trim()
  const group = groups.find(({ name }) => simplified(name) === simplified(wanted))
  const isYou = !group && wanted.toLowerCase() === ownEmail.toLowerCase()
  // Then nobody has to accept it.
  const isOwn = group?.isYours ?? (isYou && isOfGroup === true)

  const wrong = () => {
    if (!wanted) return text.missing
    if (isYou && !isOfGroup) return messages.members.isYours(false)
    if (group) return group.people === 0 ? text.unknownGroup(wanted) : undefined
    if (!wanted.includes('@')) return text.unknownGroup(wanted)
    return readEmail(wanted) ? undefined : messages.members.notAnEmail
  }
  const refuse = (said: string) => {
    setProblem(said)
    field.current!.focus()
  }
  const send = async () => {
    const to = group ? { group: group.name } : { email: wanted }
    const { isDone } = await handOver(slug, { ...to, ...(after !== 'nothing' && { roleAfter: after }) })
    const who = group ? `«${group.name}»` : wanted
    sayNext({
      text: isDone
        ? text.done(title, group ? who : undefined)
        : text.asked(who, { isGroup: group !== undefined, isTold: notified !== undefined }),
    })
    await navigate(`/manage/${slug}/members`)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (status) return
    const said = wrong()
    setProblem(undefined)
    if (said) return refuse(said)
    if (isOwn) return setStatus('confirming')
    setStatus('asking')
    try {
      await send()
    } catch (error) {
      setStatus(undefined)
      const code = statusOf(error)
      refuse(code === 409 ? text.isTheirs : code === 429 ? text.tooMany : messages.members.failed)
    }
  }
  return (
    <main className="page page--list page--passing">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}/members`}>
        <Icon name="back" />
        {messages.members.title}
      </Link>
      <div className="sharing__intro">
        <h2 className="toolbar__title">{text.title}</h2>
        <p className="page__text">{text.detail(from)}</p>
      </div>
      <form className="passing" noValidate onSubmit={(event) => void submit(event)}>
        <div className="block block--short">
          <div className="props">
            <div className="prop">
              <label className="question__label" htmlFor={id}>
                {text.to}
              </label>
              <input
                ref={field}
                className="input"
                id={id}
                type="text"
                list={`${id}-groups`}
                maxLength={254}
                autoComplete="off"
                autoCapitalize="none"
                value={written}
                aria-invalid={problem ? true : undefined}
                aria-describedby={`${id}-help${problem ? ` ${id}-problem` : ''}`}
                onChange={({ target }) => setWritten(target.value)}
              />
              <datalist id={`${id}-groups`}>
                {groups.map(({ name }) => (
                  <option key={name}>{name}</option>
                ))}
              </datalist>
              {problem && (
                <p className="question__error" id={`${id}-problem`}>
                  <Icon name="alert" />
                  <span>
                    <span className="visually-hidden">{messages.fill.error}</span> {problem}
                  </span>
                </p>
              )}
              <p className="prop__help" id={`${id}-help`}>
                {helpOf(group)}
              </p>
            </div>
            {!isOwn && (
              <fieldset className="prop">
                <legend className="question__label">{text.after(from)}</legend>
                <div className="options">
                  {afters.map((one) => (
                    <label key={one} className="option">
                      <input
                        className="option__mark"
                        type="radio"
                        name={`${id}-after`}
                        checked={after === one}
                        onChange={() => setAfter(one)}
                      />
                      <OptionText {...text.afters[one]} />
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </div>
        <Then isGroup={group !== undefined} isNow={isOwn} contact={contact} />
        <div className="passing__do">
          <Link className="button" to={`/manage/${slug}/members`}>
            {messages.confirm.cancel}
          </Link>
          <button
            type="submit"
            className="button button--primary"
            aria-disabled={status === 'asking' || undefined}
          >
            {isOwn ? text.doIt : text.ask(group !== undefined)}
          </button>
        </div>
      </form>
      {status === 'confirming' && (
        <Confirm
          title={text.confirm.title(group?.name)}
          detail={group ? text.confirm.group(group.people) : text.confirm.own(owner)}
          action={text.doIt}
          startsAtCancel
          onConfirm={send}
          onClose={() => setStatus(undefined)}
        />
      )}
    </main>
  )
}

function helpOf(group: Group | undefined) {
  if (!group || group.people === 0) return text.help
  return group.isYours ? text.ownGroup(group.people) : text.group(group.people)
}

interface ThenProps {
  isGroup: boolean
  /** Nobody has to accept it. */
  isNow: boolean
  contact: string | undefined
}

/** What changes, and all that does not. */
function Then({ isGroup, isNow, contact }: ThenProps) {
  const { slug, state, submissions } = useManagedForm()
  const { outcome } = text
  return (
    <section className="block block--short" aria-labelledby="then">
      <h3 className="block__title" id="then">
        {isNow ? outcome.now : outcome.title(isGroup)}
      </h3>
      <div className="sharing__part">
        <CheckList items={[outcome.address, outcome.submissions(submissions, state), outcome.others]} />
        <p>
          {outcome.can(isGroup)} {!isNow && <strong>{outcome.back(isGroup)}</strong>}
        </p>
        {contact && (
          <p className="sharing__text">
            {outcome.contact(contact)}
            <Link to={`/manage/${slug}/edit`}>{outcome.change}</Link>.
          </p>
        )}
      </div>
    </section>
  )
}

export const CheckList = ({ items }: { items: string[] }) => (
  <ul className="passing__list">
    {items.map((item) => (
      <li key={item}>
        <Icon name="check" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
)
