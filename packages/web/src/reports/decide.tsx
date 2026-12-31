import type { Decision, FormToReview, ReviewAction } from '@kaduforms/api'
import { useState } from 'react'
import { useNavigate, useRevalidator } from 'react-router'
import { decide, statusOf } from '../api.ts'
import { CheckProperty, TextProperty } from '../edit/fields.tsx'
import { Confirm } from '../manage/confirm.tsx'
import { type Notice, sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { dayAndTime, shortDate } from '../when.ts'

const text = messages.reports

interface Props {
  form: FormToReview
  say: (notice: Notice | undefined) => void
}

/** What can be done with a form that somebody has told about, and what has been done. */
export function Decide({ form, say }: Props) {
  const { slug, title, state, status, reports, writesTo, actions } = form
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const [isDeciding, setIsDeciding] = useState(false)
  const [asking, setAsking] = useState<'suspended' | 'closed'>()
  const failed: Notice = { text: messages.members.failed, isProblem: true }

  /** If it is not as it was seen, nothing is decided: it is seen again, and it is said why. */
  const change = async (decision: Omit<Decision, 'from'>): Promise<boolean> => {
    say(undefined)
    try {
      await decide(slug, { ...decision, from: status, ...(status === 'pending' && { seen: reports }) })
      return true
    } catch (error) {
      if (statusOf(error) !== 409) throw error
      await revalidate()
      say({ text: text.hasChanged })
      return false
    }
  }
  /** Without asking: it can be undone. */
  const atOnce = (action: () => Promise<void>) => async () => {
    if (isDeciding) return
    setIsDeciding(true)
    await action().catch(() => say(failed))
    setIsDeciding(false)
  }
  const leaveAsItIs = atOnce(async () => {
    if (!(await change({ status: 'fine' }))) return
    sayNext({
      text: text.isFine(title, state === 'open'),
      undo: async (sayThen) => {
        try {
          await decide(slug, { status: 'pending', from: 'fine' })
          await revalidate()
          sayThen({ text: text.pendingAgain(title) })
        } catch {
          sayThen(failed)
        }
      },
    })
    await navigate('/reports')
  })
  const stay = async (done: string) => {
    await revalidate()
    say({ text: `${done} ${text.haveWritten(writesTo)}` })
  }
  const openAgain = atOnce(async () => {
    if (await change({ status: 'fine' })) await stay(text.open.done)
  })
  const stop = async (decision: Omit<Decision, 'from'>, done: string) => {
    const isDone = await change(decision)
    setAsking(undefined)
    if (isDone) await stay(done)
  }

  const isStopped = status === 'suspended' || status === 'closed'
  return (
    <section className="block block--short" aria-labelledby="decide">
      <h2 className="block__title" id="decide">
        {text.whatToDo}
      </h2>
      <div className="sharing__part">
        <p className="sharing__text">{howItIs(form)}</p>
        <div className="decide__do">
          {isStopped ? (
            <button
              type="button"
              className="button"
              aria-disabled={isDeciding || undefined}
              onClick={() => void openAgain()}
            >
              {text.open.action}
            </button>
          ) : (
            <button
              type="button"
              className={`button${status === 'pending' ? ' button--primary' : ''}`}
              aria-haspopup="dialog"
              onClick={() => setAsking('suspended')}
            >
              <Icon name="suspended" />
              {text.suspend.action}
            </button>
          )}
          {status === 'pending' && (
            <button
              type="button"
              className="button"
              aria-disabled={isDeciding || undefined}
              onClick={() => void leaveAsItIs()}
            >
              {text.fine}
            </button>
          )}
          {status === 'suspended' && (
            <button
              type="button"
              className="button"
              aria-haspopup="dialog"
              onClick={() => setAsking('closed')}
            >
              {text.close.action}
            </button>
          )}
        </div>
      </div>
      {actions.length > 0 && <Done actions={actions} />}
      {asking === 'suspended' && (
        <Suspend
          form={form}
          onConfirm={(said) => stop({ status: 'suspended', ...said }, text.suspend.done)}
          onClose={() => setAsking(undefined)}
        />
      )}
      {asking === 'closed' && (
        <Close
          form={form}
          onConfirm={(message) => stop({ status: 'closed', message }, text.close.done)}
          onClose={() => setAsking(undefined)}
        />
      )}
    </section>
  )
}

/** What can be done. If it is stopped, since when, who did it, and what its owner cannot do. */
function howItIs(form: FormToReview): string {
  const { status, hidesSubmissions, actions } = form
  const { since, closed, hidden, seen } = text.decide
  if (status === 'pending' || status === 'fine') return text.decide[status]
  const { at, by } = actions[0]!
  const what =
    status === 'closed' ? closed(form, hidesSubmissions) : hidesSubmissions ? hidden(form) : seen(form)
  return `${since(dayAndTime(new Date(at)), by)} ${what}`
}

interface SuspendProps {
  form: FormToReview
  onConfirm: (said: Pick<Decision, 'message' | 'hidesSubmissions'>) => Promise<void>
  onClose: () => void
}

/** What it has received is hidden, if it is said that it asks for what nobody should write. */
function Suspend({ form, onConfirm, onClose }: SuspendProps) {
  const { suspend } = text
  const [hidesSubmissions, setHidesSubmissions] = useState(() =>
    form.told.some(({ reasons }) => reasons.includes('passwords')),
  )
  const [message, setMessage] = useState('')
  const said = message.trim()
  return (
    <Confirm
      title={suspend.ask}
      detail={`${suspend.detail} ${suspend.told(form.writesTo)}`}
      action={suspend.action}
      startsAtCancel
      onConfirm={() => onConfirm({ hidesSubmissions, ...(said && { message: said }) })}
      onClose={onClose}
    >
      <CheckProperty
        label={suspend.hide(form)}
        help={suspend.hideHelp}
        isChecked={hidesSubmissions}
        onChange={setHidesSubmissions}
      />
      <TextProperty
        id="message"
        label={suspend.say}
        help={suspend.sayHelp(form.writesTo.length > 0)}
        rows={2}
        value={message}
        onChange={setMessage}
      />
    </Confirm>
  )
}

interface CloseProps {
  form: FormToReview
  onConfirm: (message: string) => Promise<void>
  onClose: () => void
}

/** Whoever has made it deserves to know why. */
function Close({ form, onConfirm, onClose }: CloseProps) {
  const { close } = text
  const [message, setMessage] = useState('')
  const [isMissing, setIsMissing] = useState(false)
  const confirm = async () => {
    const said = message.trim()
    if (said) return onConfirm(said)
    setIsMissing(true)
    document.getElementById('message')!.focus()
  }
  return (
    <Confirm
      title={close.ask}
      detail={close.detail(form, form.hidesSubmissions)}
      action={close.action}
      startsAtCancel
      onConfirm={confirm}
      onClose={onClose}
    >
      <TextProperty
        id="message"
        label={close.why}
        help={close.whyHelp}
        isRequired
        problem={isMissing ? close.missing : undefined}
        rows={2}
        value={message}
        onChange={(next) => {
          setMessage(next)
          setIsMissing(false)
        }}
      />
    </Confirm>
  )
}

/** Who has done what, and when. */
const Done = ({ actions }: { actions: ReviewAction[] }) => (
  <div className="removed">
    <h3 className="removed__title">{text.done.title}</h3>
    <ul>
      {actions.map(({ what, by, at, message }) => (
        <li key={`${at} ${what}`}>
          <span>
            {by} {text.done.what[what]}
            {message && text.done.saying(message)}
          </span>
          <time dateTime={at}>{shortDate(new Date(at))}</time>
        </li>
      ))}
    </ul>
  </div>
)
