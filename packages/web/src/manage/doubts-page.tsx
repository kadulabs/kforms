import {
  type DoubtList,
  type DoubtNotices,
  type DoubtsOfPart,
  longestReply,
  type ReceivedDoubt,
} from '@kaduforms/api'
import { type FormEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useLoaderData, useRevalidator, useSearchParams } from 'react-router'
import { notifyOfDoubts, removeDoubt, replyToDoubts, statusOf } from '../api.ts'
import { OptionText } from '../edit/fields.tsx'
import { LongText } from '../fill/rich-text.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstallation } from '../pages/parts.tsx'
import { longDate } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { addToHelp, goToHelp, HelpEditor, isHelpBegun } from './help-editor.tsx'
import { useLookAgain } from './look-again.ts'
import { NoticeLine, useNotice } from './notice-line.tsx'
import { useIsHeld } from './stopped.tsx'
import { SavedTexts } from './saved-texts.tsx'

const text = messages.doubts

/** What has been begun and not sent, by doubt: it is there when somebody comes back to it. */
const begun = new Map<string, string>()

/** What who is answering the form has asked about it, next to the help that each part already has. */
export function DoubtsPage() {
  const { institution, keepsSubmissions } = useInstallation()
  const isHeld = useIsHeld()
  const { title, slug, takesDoubts, role } = useManagedForm()
  const { open, closed, parts, sendsEmail, published, notices } = useLoaderData<DoubtList>()
  const show = useSearchParams()[0].get('show')
  const [notice, setNotice] = useNotice()
  const { revalidate } = useRevalidator()
  useLookAgain(parts.some(({ doubts }) => doubts.some((doubt) => doubt.closed?.email === 'waiting')))
  const canEdit = role === 'owner' || role === 'editor'
  /** The parts whose help is being changed, with how many answers have been put in each one. */
  const [helping, setHelping] = useState<Record<string, number>>(() =>
    Object.fromEntries(parts.filter(({ part }) => isHelpBegun(slug, part)).map(({ part }) => [part, 0])),
  )
  const explained = parts.filter(({ moreHelp }) => moreHelp)
  /** With only some of its doubts, if there are any or if its help is being changed. */
  const withDoubts = (isShown: (doubt: ReceivedDoubt) => boolean) =>
    parts
      .map((part) => ({ ...part, doubts: part.doubts.filter(isShown) }))
      .filter(({ part, doubts }) => doubts.length > 0 || part in helping)
  const shown =
    show === 'help'
      ? explained.toSorted(byUnsolved).map((part) => ({ ...part, doubts: [] }))
      : withDoubts((doubt) => show === 'all' || !doubt.closed)
  const views = [
    { view: null, to: '', name: text.waiting, total: open },
    { view: 'all', to: '?show=all', name: text.all, total: open + closed },
    { view: 'help', to: '?show=help', name: text.helps, total: explained.length },
  ]
  const changeHelp = (part: DoubtsOfPart, answer?: string) => {
    if (answer) addToHelp(slug, part, published!, answer)
    const added = (helping[part.part] ?? 0) + (answer ? 1 : 0)
    flushSync(() => setHelping({ ...helping, [part.part]: added }))
    goToHelp(part, answer !== undefined || show === 'help')
  }
  const stopHelping = (part: DoubtsOfPart) => {
    const { [part.part]: _, ...others } = helping
    flushSync(() => setHelping(others))
  }
  const reply = async (part: DoubtsOfPart, { doubts, answer, isForHelp }: Reply) => {
    const { done } = await replyToDoubts(slug, { doubts, ...(answer && { answer }) })
    for (const id of doubts) begun.delete(id)
    await revalidate()
    const others = doubts.length - done.length
    setNotice({
      text: [
        done.length > 0 && (answer ? text.done(done.length) : text.isClosed),
        others > 0 && text.others(others),
      ]
        .filter(Boolean)
        .join(' '),
    })
    if (isForHelp) changeHelp(part, answer)
  }
  const remove = async (doubt: ReceivedDoubt) => {
    try {
      await removeDoubt(slug, doubt.id)
    } catch (error) {
      // Somebody else has done it.
      if (statusOf(error) !== 404) throw error
    }
    begun.delete(doubt.id)
    await revalidate()
    setNotice({ text: text.remove.done })
  }
  const canRemove = role === 'owner' && !keepsSubmissions && !isHeld
  const notify = async (isNotified: boolean) => {
    try {
      await notifyOfDoubts(slug, isNotified)
      await revalidate()
      setNotice(undefined)
    } catch {
      setNotice({ text: text.notNotified, isProblem: true })
    }
  }
  /** There can be another one. */
  const canArrive = takesDoubts || open > 0
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <div className="toolbar toolbar--views">
        <h2 className="toolbar__title">{text.title}</h2>
        {(open + closed > 0 || explained.length > 0) && (
          <nav className="views" aria-label={text.show}>
            {views.map(({ view, to, name, total }) => (
              <Link
                key={name}
                to={`/manage/${slug}/doubts${to}`}
                aria-current={view === show ? 'page' : undefined}
              >
                {name} <span className="toolbar__count">{total.toLocaleString('es-ES')}</span>
              </Link>
            ))}
          </nav>
        )}
        {notices?.isMine !== undefined && canArrive && (
          <label className="option queries__notify">
            <input
              className="option__mark"
              type="checkbox"
              checked={notices.isMine}
              onChange={({ target }) => void notify(target.checked)}
            />
            <OptionText name={text.notify} />
          </label>
        )}
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      {!takesDoubts && (
        <p className="list-note">
          {text.off} {canEdit && <Link to={`/manage/${slug}/settings`}>{messages.managedForm.settings}</Link>}
        </p>
      )}
      {shown.length > 0 ? (
        shown.map((part) => (
          <OfPart
            key={part.part}
            part={part}
            isOfHelp={show === 'help'}
            sendsEmail={sendsEmail}
            onReply={(answered) => reply(part, answered)}
            {...(canRemove && { onRemove: remove })}
            {...(canEdit && published && !part.isGone && { onHelp: (answer) => changeHelp(part, answer) })}
          >
            {published && part.part in helping && (
              <HelpEditor
                key={helping[part.part]}
                slug={slug}
                part={part}
                published={published}
                isAdded={helping[part.part]! > 0}
                onDone={(done) => {
                  stopHelping(part)
                  setNotice(done)
                }}
                onCancel={() => stopHelping(part)}
              />
            )}
          </OfPart>
        ))
      ) : (
        <div className="block">
          <EmptyMessage
            icon="ask"
            {...(show === 'help' ? text.noHelps : open + closed > 0 ? text.nothingWaiting : text.nothing)}
          />
        </div>
      )}
      {notices && canArrive && <WhoIsTold {...notices} />}
    </main>
  )
}

/** First, the help that has been of no use more times. */
const byUnsolved = ({ opinions: one }: DoubtsOfPart, { opinions: other }: DoubtsOfPart) =>
  (other?.unsolved ?? 0) - (one?.unsolved ?? 0)

/** Without anybody, a doubt can wait for days. */
function WhoIsTold({ isMine, others }: DoubtNotices) {
  const said = [
    others.length > 0 ? text.told(others, isMine === true) : !isMine && text.nobody,
    isMine === undefined && text.cannotNotify,
  ].filter(Boolean)
  return said.length > 0 && <p className="list-note">{said.join(' ')}</p>
}

/** Without an answer, they are only closed. */
interface Reply {
  doubts: string[]
  answer?: string
  /** What is answered is also going to be in the help. */
  isForHelp?: boolean
}

interface PartProps {
  part: DoubtsOfPart
  /** What is being looked at is its help, and not its doubts. */
  isOfHelp: boolean
  sendsEmail: boolean
  onReply: (reply: Reply) => Promise<void>
  /** To remove one for ever. Nothing if it cannot be done. */
  onRemove?: (doubt: ReceivedDoubt) => Promise<void>
  /** To change its help, with an answer in it or without any. Nothing if it cannot be done. */
  onHelp?: (answer?: string) => void
  /** Where it is changed. */
  children?: ReactNode
}

/** What it is called: a page and a block can have no title. */
const nameOf = ({ kind, name, page }: DoubtsOfPart) =>
  name || (kind === 'block' ? text.noTitle : page ? text.page(page.number, '') : text.wholeForm)

function OfPart({ part, isOfHelp, sendsEmail, onReply, onRemove, onHelp, children }: PartProps) {
  const id = useId()
  const { kind, page, isGone, doubts } = part
  const where = isGone ? text.gone : page && kind !== 'page' && text.page(page.number, page.title)
  return (
    <section className="block block--short" aria-labelledby={id}>
      <div className="block__bar">
        <h3 className="block__title" id={id}>
          {kind === 'page' && page && part.name ? text.page(page.number, page.title) : nameOf(part)}
        </h3>
        {where && <p className="queries__where">{where}</p>}
      </div>
      {!isGone && (
        <Help part={part} isOfHelp={isOfHelp} onChange={onHelp}>
          {children}
        </Help>
      )}
      {doubts.length > 0 && (
        <ol className="notes__list queries">
          {doubts.map((doubt) => (
            <li key={doubt.id}>
              <One
                doubt={doubt}
                others={doubts.filter((other) => other !== doubt && !other.closed)}
                sendsEmail={sendsEmail}
                onReply={onReply}
                {...(onRemove && { onRemove })}
                {...(onHelp && { onHelp })}
              />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

interface HelpProps extends Pick<PartProps, 'part' | 'isOfHelp'> {
  onChange: PartProps['onHelp']
  children: ReactNode
}

/** What who asks could already read. */
function Help({ part, isOfHelp, onChange, children }: HelpProps) {
  const { help, moreHelp, format, opinions } = part
  const button = useRef<HTMLButtonElement>(null)
  const isChanging = Boolean(children)
  const [isOpen, setIsOpen] = useState(false)
  // Who has just left it was in a field that is no longer there.
  const wasChanging = useRef(isChanging)
  useLayoutEffect(() => {
    if (wasChanging.current && !isChanging) button.current?.focus()
    wasChanging.current = isChanging
  }, [isChanging])
  const hasAny = Boolean(help || moreHelp)
  const canChange = part.isToAccept ? Boolean(moreHelp) : hasAny
  return (
    <div className={`queries__help${isChanging ? ' queries__help--changing' : ''}`}>
      {hasAny ? (
        <details
          className="fold"
          open={isOpen || isChanging}
          onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}
        >
          <summary>
            {part.isToAccept ? text.toAccept : text.help}
            <Icon name="menu" />
          </summary>
          {help && <LongText className="more-help__text" text={help} marks={format?.help} />}
          {moreHelp && <LongText className="more-help__text" text={moreHelp} marks={format?.moreHelp} />}
        </details>
      ) : (
        <p>{text.noHelp}</p>
      )}
      {opinions ? <p>{text.solved(opinions)}</p> : isOfHelp && <p>{text.noOpinions}</p>}
      {children ||
        (onChange && (
          <button ref={button} type="button" className="link-button" onClick={() => onChange()}>
            {canChange ? text.changing.change : text.changing.write}
            <span className="visually-hidden"> {text.changing.of(nameOf(part))}</span>
          </button>
        ))}
    </div>
  )
}

const whoAsks = ({ person, email }: ReceivedDoubt) => person ?? email

interface OneProps extends Omit<PartProps, 'part' | 'isOfHelp' | 'children'> {
  doubt: ReceivedDoubt
  /** The ones about the same that also wait. */
  others: ReceivedDoubt[]
}

function One({ doubt, others, sendsEmail, onReply, onRemove, onHelp }: OneProps) {
  const { id, person, email, askedAt, answered, closed } = doubt
  const [isReplying, setIsReplying] = useState(() => begun.has(id))
  const [hasFailed, setHasFailed] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const start = () => {
    flushSync(() => setIsReplying(true))
    document.getElementById(`reply-${id}`)?.focus()
  }
  const cancel = () => {
    begun.delete(id)
    flushSync(() => setIsReplying(false))
    button.current?.focus()
  }
  const close = async () => {
    setHasFailed(false)
    try {
      await onReply({ doubts: [id] })
    } catch {
      setHasFailed(true)
    }
  }
  return (
    <>
      <p className="notes__who">
        <strong>{whoAsks(doubt)}</strong>
        {person && <span>{email}</span>}
        <time dateTime={askedAt}>{longDate(new Date(askedAt))}</time>
      </p>
      <p className="notes__text">{doubt.text}</p>
      {answered && answered.length > 0 && (
        <details className="fold queries__answered">
          <summary>
            {text.answered}
            <Icon name="menu" />
          </summary>
          <dl>
            {/* Two questions can be called the same. */}
            {Object.entries(answered).map(([place, { label, lines }]) => (
              <div key={place} className="answer">
                <dt>{label}</dt>
                {lines.map((line) => (
                  <dd key={line}>{line}</dd>
                ))}
              </div>
            ))}
          </dl>
        </details>
      )}
      {closed && <Closed {...closed} />}
      {isReplying ? (
        <Replying
          doubt={doubt}
          others={others}
          sendsEmail={sendsEmail}
          onReply={async (reply) => {
            await onReply(reply)
            setIsReplying(false)
          }}
          {...(onHelp && { onHelp })}
          onCancel={cancel}
        />
      ) : (
        <p className="queries__do">
          {closed?.answer === undefined ? (
            <button ref={button} type="button" className="button" onClick={start}>
              {text.reply}
              <span className="visually-hidden"> {text.to(whoAsks(doubt))}</span>
            </button>
          ) : (
            onHelp && (
              <button type="button" className="link-button" onClick={() => onHelp(closed.answer)}>
                {text.changing.add}
                <span className="visually-hidden"> {text.changing.answerTo(whoAsks(doubt))}</span>
              </button>
            )
          )}
          {!closed && (
            <button type="button" className="link-button" onClick={() => void close()}>
              {text.close}
              <span className="visually-hidden"> {text.to(whoAsks(doubt))}</span>
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              className="link-button"
              aria-haspopup="dialog"
              onClick={() => setIsRemoving(true)}
            >
              {text.remove.action}
              <span className="visually-hidden"> {text.remove.of(whoAsks(doubt))}</span>
            </button>
          )}
        </p>
      )}
      {isRemoving && (
        <Confirm
          isFinal
          title={text.remove.ask(whoAsks(doubt))}
          detail={
            !closed
              ? text.remove.unanswered
              : closed.answer === undefined
                ? text.remove.isFinal
                : text.remove.withAnswer
          }
          action={text.remove.action}
          onConfirm={() => onRemove!(doubt)}
          onClose={() => setIsRemoving(false)}
        />
      )}
      <div role="alert">
        {hasFailed && <p className="notice notice--problem">{messages.confirm.failed}</p>}
      </div>
    </>
  )
}

function Closed({ at, by, answer, email }: NonNullable<ReceivedDoubt['closed']>) {
  const when = longDate(new Date(at))
  if (answer === undefined) return <p className="queries__closed">{text.closedBy(by, when)}</p>
  return (
    <div className="queries__reply">
      <p className="notes__who">
        <strong>{text.by(by)}</strong>
        <time dateTime={at}>{when}</time>
        {email && (
          <span className={email === 'failed' ? 'queries__failed' : undefined}>{text.emails[email]}</span>
        )}
      </p>
      <p className="notes__text">{answer}</p>
    </div>
  )
}

interface ReplyingProps extends OneProps {
  onCancel: () => void
}

function Replying({ doubt, others, sendsEmail, onReply, onHelp, onCancel }: ReplyingProps) {
  const field = `reply-${doubt.id}`
  const [answer, setAnswer] = useState(() => begun.get(doubt.id) ?? '')
  const [also, setAlso] = useState<string[]>([])
  const [isForHelp, setIsForHelp] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [isSending, setIsSending] = useState(false)
  const write = (next: string) => {
    setAnswer(next)
    setProblem(undefined)
    begun.set(doubt.id, next)
  }
  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (isSending) return
    if (!answer.trim()) {
      setProblem(text.noText)
      document.getElementById(field)?.focus()
      return
    }
    setIsSending(true)
    try {
      const some = others.filter(({ id }) => also.includes(id)).map(({ id }) => id)
      await onReply({ doubts: [doubt.id, ...some], answer: answer.trim(), isForHelp })
    } catch {
      setProblem(messages.confirm.failed)
      setIsSending(false)
    }
  }
  return (
    <form className="queries__new" noValidate onSubmit={(event) => void send(event)}>
      <label className="question__label" htmlFor={field}>
        {text.label}
      </label>
      <textarea
        id={field}
        className="input"
        rows={3}
        maxLength={longestReply}
        aria-invalid={problem === text.noText || undefined}
        aria-describedby={problem ? `${field}-problem ${field}-help` : `${field}-help`}
        value={answer}
        onChange={({ target }) => write(target.value)}
      />
      {problem && (
        <p className="question__error" id={`${field}-problem`} role="alert">
          <Icon name="alert" />
          <span>{problem}</span>
        </p>
      )}
      <p className="prop__help" id={`${field}-help`}>
        {sendsEmail ? text.byEmail : text.here}
      </p>
      <SavedTexts field={field} written={answer} longest={longestReply} onWrite={write} />
      {others.length > 0 && (
        <fieldset className="prop">
          <legend className="question__label">{text.also}</legend>
          <div className="options">
            {others.map((other) => (
              <label key={other.id} className="option">
                <input
                  className="option__mark"
                  type="checkbox"
                  checked={also.includes(other.id)}
                  onChange={({ target }) =>
                    setAlso(target.checked ? [...also, other.id] : also.filter((id) => id !== other.id))
                  }
                />
                <OptionText name={whoAsks(other)} description={other.text} />
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {onHelp && (
        <label className="option">
          <input
            className="option__mark"
            type="checkbox"
            checked={isForHelp}
            onChange={({ target }) => setIsForHelp(target.checked)}
          />
          <OptionText name={text.changing.also} description={text.changing.alsoHelp} />
        </label>
      )}
      <div className="doubts__do">
        <button type="button" className="button" onClick={onCancel}>
          {messages.confirm.cancel}
        </button>
        <button type="submit" className="button button--primary" aria-disabled={isSending || undefined}>
          {text.send(1 + also.length)}
        </button>
      </div>
    </form>
  )
}
