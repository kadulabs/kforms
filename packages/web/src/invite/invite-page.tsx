import { type EmailCheck, type MailingProposal, mostEmails } from '@kaduforms/api'
import { readEmails, withoutEmails } from '@kaduforms/core'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { allow, checkEmails, invite, sampleOfInvitation, statusOf } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import { Bold } from './bold.tsx'
import { useSendsEmail } from './invite-block.tsx'
import { FieldProblem, MailingForm } from './mailing-form.tsx'

const { invite: text, block } = messages.invitations
/** Without waiting, each letter would ask the server. */
const pause = 400
/** The ones that can be added to the list of who can answer at once. */
const mostInList = 2000

const asKeys = (emails: string[]) => new Set(emails.map((email) => email.toLowerCase()))

/** To invite people to answer the form, by their address. */
export function InvitePage() {
  const { slug } = useManagedForm()
  const proposal = useLoaderData<MailingProposal>()
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const [pasted, setPasted] = useState('')
  const [hasAsked, setHasAsked] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const read = useMemo(() => readEmails(pasted), [pasted])
  const { known, check } = useCheck(slug, read.emails)
  const toInvite = read.emails.filter((email) => !known.invited.has(email.toLowerCase()))
  const problem = whatIsWrong(toInvite.length, read.emails.length, proposal.left, hasAsked)

  if (!useSendsEmail()) return <Navigate to={`/manage/${slug}/share`} replace />

  const canAsk = async () => {
    setHasAsked(true)
    // Somebody may have been invited since they were pasted.
    const invited = read.emails.length > 0 ? asKeys((await check()).invited) : new Set()
    const isThereAnybody = read.emails.some((email) => !invited.has(email.toLowerCase()))
    if (!isThereAnybody) field.current?.focus()
    return isThereAnybody
  }
  const remove = (emails: string[]) => {
    const gone = asKeys(emails)
    setPasted(withoutEmails(pasted, ({ email }) => email !== undefined && gone.has(email.toLowerCase())))
  }
  return (
    <MailingForm
      sample={sampleOfInvitation(slug, { isReminder: false })}
      proposal={proposal}
      title={block.title}
      back={{ to: `/manage/${slug}/share`, text: text.back }}
      action={text.send(toInvite.length)}
      isOff={problem !== undefined && toInvite.length > 0}
      onAsk={canAsk}
      question={{ title: text.ask(toInvite.length), detail: text.askDetail }}
      onSend={async (mailing) => {
        try {
          await invite(slug, { ...mailing, emails: toInvite })
        } catch (error) {
          if (statusOf(error) !== 409) throw error
          // It has been closed, or there are fewer left for today: what is asked for again says it.
          return revalidate()
        }
        sayNext({ text: text.sent(toInvite.length) })
        return navigate(`/manage/${slug}/share/invitations`)
      }}
    >
      <div className="props">
        <FromList {...proposal} pasted={read.emails} onAdd={(emails) => setPasted(joined(pasted, emails))} />
        <div className="prop">
          <label className="question__label" htmlFor="to">
            {text.emails}
          </label>
          <textarea
            ref={field}
            className="input invite__box"
            id="to"
            rows={6}
            autoComplete="off"
            spellCheck={false}
            value={pasted}
            aria-invalid={problem ? true : undefined}
            aria-describedby={`${problem ? 'to-problem ' : ''}to-help`}
            onChange={({ target }) => {
              setPasted(target.value)
              setHasAsked(false)
            }}
          />
          {problem && <FieldProblem id="to-problem">{problem}</FieldProblem>}
          <p className="prop__help" id="to-help">
            {text.emailsHelp}
          </p>
        </div>
        <Found
          total={toInvite.length}
          wrong={read.wrong}
          repeated={read.repeated}
          invited={read.emails.filter((email) => known.invited.has(email.toLowerCase()))}
          notAllowed={toInvite.filter((email) => known.notAllowed.has(email.toLowerCase()))}
          onRemove={remove}
          onRemoveWrong={() => setPasted(withoutEmails(pasted, ({ email }) => email === undefined))}
          onRemoveRepeated={() => setPasted(withoutEmails(pasted, ({ isRepeated }) => isRepeated))}
          onAllow={async (emails) => {
            for (let from = 0; from < emails.length; from += mostInList)
              await allow(slug, { emails: emails.slice(from, from + mostInList) })
            await check()
          }}
        />
      </div>
    </MailingForm>
  )
}

const joined = (pasted: string, emails: string[]) => [pasted.trimEnd(), ...emails].filter(Boolean).join('\n')

/** Nothing if they can be sent, or if nobody has pressed the button yet. */
function whatIsWrong(toInvite: number, written: number, left: number, hasAsked: boolean): string | undefined {
  if (toInvite > left) return text.tooMany(left, toInvite - left)
  if (written > mostEmails) return text.tooManyAtOnce(mostEmails)
  if (!hasAsked || toInvite > 0) return undefined
  return written > 0 ? text.allInvited : text.noEmails
}

/** What the server knows of the ones that are written: who has already been invited, and who could not answer. */
function useCheck(slug: string, emails: string[]) {
  const [found, setFound] = useState<EmailCheck>({ invited: [], notAllowed: [] })
  const known = useMemo(
    () => ({ invited: asKeys(found.invited), notAllowed: asKeys(found.notAllowed) }),
    [found],
  )
  const asked = emails.length <= mostEmails ? emails.join('\n') : ''
  const check = async () => {
    const checked = await checkEmails(slug, asked.split('\n'))
    setFound(checked)
    return checked
  }
  useEffect(() => {
    if (!asked) return undefined
    let isStillThere = true
    const timer = setTimeout(async () => {
      // If it does not arrive, it is asked again before sending them.
      const checked = await checkEmails(slug, asked.split('\n')).catch(() => undefined)
      if (checked && isStillThere) setFound(checked)
    }, pause)
    return () => {
      isStillThere = false
      clearTimeout(timer)
    }
  }, [slug, asked])
  return { known, check }
}

interface FromListProps extends Pick<MailingProposal, 'allowed' | 'groups'> {
  pasted: string[]
  onAdd: (emails: string[]) => void
}

/** If the form has a list of who can answer, they are most of the times the ones that have to be invited. */
function FromList({ allowed, groups, pasted, onAdd }: FromListProps) {
  const written = asKeys(pasted)
  const missing = allowed.filter((email) => !written.has(email.toLowerCase()))
  if (allowed.length === 0 && groups === 0) return null
  return (
    <div className="invite__list">
      {allowed.length > 0 && (
        <button
          type="button"
          className="button"
          aria-disabled={missing.length === 0 || undefined}
          onClick={() => onAdd(missing)}
        >
          <Icon name={missing.length === 0 ? 'check' : 'plus'} />
          {missing.length === 0 ? text.list.added(allowed.length) : text.list.add(allowed.length)}
        </button>
      )}
      {groups > 0 && <p className="prop__help">{text.list.groups(groups)}</p>}
    </div>
  )
}

interface FoundProps {
  /** How many are going to be invited. */
  total: number
  wrong: { written: string; line: number }[]
  repeated: string[]
  invited: string[]
  notAllowed: string[]
  onRemove: (emails: string[]) => void
  onRemoveWrong: () => void
  onRemoveRepeated: () => void
  onAllow: (emails: string[]) => Promise<void>
}

/** What has been understood of what is written, and what can be done with what is not right. */
function Found({ total, wrong, repeated, invited, notAllowed, ...on }: FoundProps) {
  const { found } = text
  const [status, setStatus] = useState<'adding' | 'failed'>()
  const add = async () => {
    if (status === 'adding') return
    setStatus('adding')
    try {
      await on.onAllow(notAllowed)
      setStatus(undefined)
    } catch {
      setStatus('failed')
    }
  }
  const hasSomething = total + wrong.length + repeated.length + invited.length > 0
  return (
    <div role="status">
      {hasSomething && (
        <ul className="found">
          {total > 0 && (
            <Line kind="good" icon="check">
              {found.good(total)}
            </Line>
          )}
          {wrong.length > 0 && (
            <Line
              kind="wrong"
              icon="alert"
              which={found.wrongOnes(wrong.map(({ written, line }) => found.inLine(written, line)))}
              actions={
                <Remove
                  total={wrong.length}
                  which={found.whichWrong(wrong.length)}
                  onPress={on.onRemoveWrong}
                />
              }
            >
              {found.wrong(wrong.length)}
            </Line>
          )}
          {notAllowed.length > 0 && (
            <Line
              kind="wrong"
              icon="alert"
              which={found.some(notAllowed)}
              actions={
                <>
                  <button
                    type="button"
                    className="link-button"
                    aria-disabled={status === 'adding' || undefined}
                    onClick={() => void add()}
                  >
                    {found.allow(notAllowed.length)}
                    <span className="visually-hidden"> {found.whichNotAllowed(notAllowed.length)}</span>
                  </button>
                  <Remove
                    total={notAllowed.length}
                    which={found.whichNotAllowed(notAllowed.length)}
                    onPress={() => on.onRemove(notAllowed)}
                  />
                </>
              }
            >
              {found.notAllowed(notAllowed.length)}
            </Line>
          )}
          {invited.length > 0 && (
            <Line
              kind="known"
              icon="email"
              which={found.some(invited)}
              actions={
                <Remove
                  total={invited.length}
                  which={found.whichInvited(invited.length)}
                  onPress={() => on.onRemove(invited)}
                />
              }
            >
              {found.invited(invited.length)}
            </Line>
          )}
          {repeated.length > 0 && (
            <Line
              kind="twice"
              icon="copy"
              which={found.some(repeated)}
              actions={
                <Remove
                  total={repeated.length}
                  which={found.whichRepeated(repeated.length)}
                  onPress={on.onRemoveRepeated}
                />
              }
            >
              {found.repeated(repeated.length)}
            </Line>
          )}
        </ul>
      )}
      {status === 'failed' && <p className="notice notice--problem">{messages.settings.allowlist.failed}</p>}
    </div>
  )
}

interface LineProps {
  kind: 'good' | 'wrong' | 'known' | 'twice'
  icon: IconName
  /** The first ones. */
  which?: string
  actions?: ReactNode
  children: string
}

const Line = ({ kind, icon, which, actions, children }: LineProps) => (
  <li className={`found__${kind}`}>
    <Icon name={icon} />
    <div>
      <p>
        <Bold>{children}</Bold>
      </p>
      {which && <p className="found__which">{which}</p>}
    </div>
    {actions && <div className="found__do">{actions}</div>}
  </li>
)

interface RemoveProps {
  total: number
  which: string
  onPress: () => void
}

const Remove = ({ total, which, onPress }: RemoveProps) => (
  <button type="button" className="link-button" onClick={onPress}>
    {text.found.remove(total)}
    <span className="visually-hidden"> {which}</span>
  </button>
)
