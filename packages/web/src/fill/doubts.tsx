import { longestDoubt, type OwnDoubt } from '@kaduforms/api'
import { type FormPart, type Page, partsIn, problemText, readEmail } from '@kaduforms/core'
import {
  createContext,
  type FormEvent,
  type ReactNode,
  use,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import { statusOf } from '../api.ts'
import { Icon, OptionName } from '../pages/parts.tsx'
import { shortDate } from '../when.ts'
import { useLang, useReadingIn, useWords } from '../words/reading-in.tsx'
import type { Asking } from './filling.ts'
import { LongText } from './rich-text.tsx'

interface Shared {
  /** What its person has already asked about this form. */
  own: OwnDoubt[]
  /** To ask about something of the page. Nothing if it cannot be done here. */
  ask?: (part: string) => void
  /** Whether the help of each part was enough, if somebody has said it. */
  enough: Record<string, boolean>
  say?: (part: string, isSolved: boolean) => void
}

/** Without anything around, as in the editor, nobody asks anything. */
const Context = createContext<Shared>({ own: [], enough: {} })
export const useDoubts = (): Shared => use(Context)

/** What is being asked. It stays when who answers goes to another page. */
export interface DoubtsState {
  asking: Asking | undefined
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  /** What was chosen, that can be of another page. */
  part: string | undefined
  setPart: (part: string) => void
  own: OwnDoubt[]
  add: (doubt: OwnDoubt) => void
  enough: Shared['enough']
  setEnough: (enough: Shared['enough']) => void
  /** From where it was opened, to go back there. */
  from: HTMLElement | undefined
  setFrom: (from: HTMLElement | undefined) => void
}

export function useDoubtsState(asking: Asking | undefined): DoubtsState {
  const [isOpen, setIsOpen] = useState(false)
  const [part, setPart] = useState<string>()
  const [added, setAdded] = useState<OwnDoubt[]>([])
  const [from, setFrom] = useState<HTMLElement>()
  const [enough, setEnough] = useState<Shared['enough']>({})
  const before = asking?.own
  const own = useMemo(() => {
    const known = before ?? []
    // The server can have sent them since then.
    return [...known, ...added.filter(({ id }) => !known.some((each) => each.id === id))]
  }, [before, added])
  return {
    asking,
    isOpen,
    setIsOpen,
    part,
    setPart,
    own,
    add: (doubt) => setAdded((all) => [...all, doubt]),
    enough,
    setEnough,
    from,
    setFrom,
  }
}

/** So that each part of the page shows what has been asked about it, and lets ask more. */
export function WithDoubts({ state, children }: { state: DoubtsState; children: ReactNode }) {
  const { asking, own, setPart, setIsOpen, setFrom, enough, setEnough } = state
  const ask = (part: string) => {
    flushSync(() => {
      setFrom(document.activeElement as HTMLElement)
      setPart(part)
      setIsOpen(true)
    })
    document.getElementById(textId)?.focus()
  }
  const say = (part: string, isSolved: boolean) => {
    setEnough({ ...enough, [part]: isSolved })
    // If it does not arrive, whoever is answering has nothing to do about it.
    asking!.sayOfHelp({ part, isSolved }).catch(() => undefined)
  }
  return <Context value={asking ? { own, ask, enough, say } : { own, enough }}>{children}</Context>
}

/** There is only one in the page. */
const textId = 'doubt-text'

/** What somebody has asked about a part of the form, and what it has been answered. It opens in its place. */
export function OwnDoubts({ doubts }: { doubts: OwnDoubt[] }) {
  const { doubts: text } = useWords()
  if (doubts.length === 0) return null
  const answered = doubts.filter(({ answer }) => answer !== undefined).length
  const isWaiting = doubts.every(({ closedAt }) => !closedAt)
  return (
    <details className="fold more-help">
      <summary>
        {answered > 0 ? text.answeredHere(answered) : isWaiting ? text.waitingHere(doubts.length) : text.mine}
        <Icon name="menu" />
      </summary>
      <div className="more-help__text">
        {doubts.map((doubt) => (
          <Doubt key={doubt.id} doubt={doubt} />
        ))}
      </div>
    </details>
  )
}

/** What was asked, and the answer. */
export function Doubt({ doubt: { text: asked, askedAt, closedAt, answer } }: { doubt: OwnDoubt }) {
  const words = useWords()
  const { doubts: text } = words
  const { ofPage } = useReadingIn()
  const when = (date: string) => shortDate(new Date(date), words)
  return (
    <div className="doubt">
      <p className="doubt__when">{text.asked(when(askedAt))}</p>
      <LongText className="doubt__text" text={asked} lang={ofPage} />
      {closedAt && answer !== undefined ? (
        <>
          <p className="doubt__when">{text.answer(when(closedAt))}</p>
          <LongText className="doubt__text" text={answer} lang={ofPage} />
        </>
      ) : (
        <p className="doubt__when">{closedAt ? text.closed : text.waiting}</p>
      )}
    </div>
  )
}

/** The ones that can be chosen: the page, what is asked in it, and what only says something. */
const choosable = (page: Page): FormPart[] =>
  partsIn({ pages: [page] }).filter(({ id, kind, name }) => {
    const block = kind === 'block' && page.blocks.find((each) => each.id === id)
    return !block || (name && (block.moreHelp || block.questions.length === 0))
  })

const isBlank = (value: unknown) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)

/** What has been written in this page, without the files: nobody else can open them until they are sent. */
const answersOf = (page: Page, values: Record<string, unknown>) =>
  Object.fromEntries(
    page.blocks
      .flatMap(({ questions }) => questions)
      .filter(({ id, type }) => type !== 'file' && !isBlank(values[id]))
      .map(({ id }) => [id, values[id]]),
  )

interface Props {
  state: DoubtsState
  page: Page
  /** The form has no other one. */
  isOnly: boolean
  /** What is written in all of it. */
  values: Record<string, unknown>
}

/** At the foot of each page: to ask something without leaving what is being answered. */
export function AskDoubt({ state, page, isOnly, values }: Props) {
  const { asking, isOpen, setIsOpen, from, setFrom } = state
  const { doubts: text } = useWords()
  const button = useRef<HTMLButtonElement>(null)
  if (!asking) return null
  const close = () => {
    flushSync(() => setIsOpen(false))
    const before = from?.isConnected ? from : button.current
    before?.focus()
    setFrom(undefined)
  }
  const open = () => {
    flushSync(() => setIsOpen(true))
    document.getElementById(textId)?.focus()
  }
  if (!isOpen)
    return (
      <p className="doubts">
        <button ref={button} type="button" className="link-button" onClick={open}>
          <Icon name="ask" />
          {text.ask}
        </button>
      </p>
    )
  return <Writing state={{ ...state, asking }} page={page} isOnly={isOnly} values={values} onClose={close} />
}

type Wrong = Partial<Record<'text' | 'email' | 'all', string>>

interface WritingProps extends Props {
  state: DoubtsState & { asking: Asking }
  onClose: () => void
}

function Writing({ state, page, isOnly, values, onClose }: WritingProps) {
  const { asking, part: chosen, setPart, add, from } = state
  const { doubts: text, fill, reading, language } = useWords()
  const langOf = useLang()
  const id = useId()
  const [said, setSaid] = useState('')
  const [email, setEmail] = useState('')
  const [sendsAnswers, setSendsAnswers] = useState(false)
  const [wrong, setWrong] = useState<Wrong>({})
  const [isSending, setIsSending] = useState(false)
  const [isSent, setIsSent] = useState(false)
  /** If it has to be sent again, it is the same one. */
  const [key, setKey] = useState(() => crypto.randomUUID())
  const fields = useRef<HTMLFormElement>(null)

  const parts = choosable(page)
  // It was chosen in another page, or it is in a block without a name.
  const part = parts.some((each) => each.id === chosen) ? chosen! : page.id
  const answers = answersOf(page, values)
  const canSendAnswers = !asking.isAnonymous && Object.keys(answers).length > 0
  const to = asking.isKnown ? asking.to : email.trim()

  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (isSending) return
    const found: Wrong = {
      ...(!said.trim() && { text: text.noText }),
      ...(!asking.isKnown &&
        !readEmail(email) && {
          email: email.trim() ? problemText({ code: 'not-an-email' }, undefined, language) : text.noEmail,
        }),
    }
    setWrong(found)
    const [first] = Object.keys(found)
    if (first) return fields.current!.querySelector<HTMLElement>(`[name='${first}']`)!.focus()
    setIsSending(true)
    try {
      await asking.ask({
        key,
        part,
        text: said.trim(),
        ...(!asking.isKnown && { email: email.trim() }),
        ...(sendsAnswers && canSendAnswers && { answers }),
      })
      if (asking.isKnown) add({ id: key, part, text: said.trim(), askedAt: new Date().toISOString() })
      setIsSent(true)
    } catch (error) {
      const status = statusOf(error)
      setWrong({
        all: status === 429 ? text.tooMany : status === 409 || status === 410 ? text.over : text.failed,
      })
    }
    setIsSending(false)
  }
  const askAnother = () => {
    setSaid('')
    setSendsAnswers(false)
    setKey(crypto.randomUUID())
    flushSync(() => setIsSent(false))
    document.getElementById(textId)?.focus()
  }

  const describedBy = (name: 'text' | 'email') => (wrong[name] ? `${id}-${name}-error` : undefined)
  const problem = (name: 'text' | 'email') =>
    wrong[name] && (
      <p className="question__error" id={`${id}-${name}-error`}>
        <Icon name="alert" />
        <span>
          <span className="visually-hidden">{fill.error}</span> {wrong[name]}
        </span>
      </p>
    )
  return (
    <section className="block block--short doubts" aria-labelledby={`${id}-title`}>
      <h3 className="block__title" id={`${id}-title`}>
        {text.title}
      </h3>
      {isSent ? (
        <Sent isTrial={asking.isTrial} to={to}>
          <button type="button" className="button" onClick={askAnother}>
            {text.another}
          </button>
          <button type="button" className="button button--primary" onClick={onClose}>
            {from ? text.back : reading.close}
          </button>
        </Sent>
      ) : (
        <form ref={fields} className="props" noValidate onSubmit={(event) => void send(event)}>
          {parts.length > 1 && (
            <div className="prop">
              <label className="question__label" htmlFor={`${id}-part`}>
                {text.about}
              </label>
              <select
                id={`${id}-part`}
                className="input"
                value={part}
                onChange={({ target }) => setPart(target.value)}
              >
                {parts.map(({ id: each, kind, name }) => (
                  <option key={each} value={each} lang={kind === 'page' ? undefined : langOf(name)}>
                    {kind === 'page' ? (isOnly ? text.wholeForm : text.wholePage) : name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="prop">
            <label className="question__label" htmlFor={textId}>
              {text.text}
            </label>
            <textarea
              id={textId}
              name="text"
              className="input"
              rows={3}
              maxLength={longestDoubt}
              value={said}
              aria-invalid={wrong.text ? true : undefined}
              aria-describedby={describedBy('text')}
              onChange={({ target }) => setSaid(target.value)}
            />
            {problem('text')}
          </div>
          {!asking.isKnown && (
            <div className="prop">
              <label className="question__label" htmlFor={`${id}-email`}>
                {text.email}
              </label>
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                className="input"
                autoComplete="email"
                maxLength={254}
                value={email}
                aria-invalid={wrong.email ? true : undefined}
                aria-describedby={[describedBy('email'), `${id}-email-help`].filter(Boolean).join(' ')}
                onChange={({ target }) => setEmail(target.value)}
              />
              {problem('email')}
              <p className="prop__help" id={`${id}-email-help`}>
                {text.emailHelp}
              </p>
            </div>
          )}
          {canSendAnswers && (
            <label className="option">
              <input
                className="option__mark"
                type="checkbox"
                checked={sendsAnswers}
                onChange={({ target }) => setSendsAnswers(target.checked)}
              />
              <OptionName name={isOnly ? text.withAllAnswers : text.withAnswers} />
            </label>
          )}
          <p className="prop__help">
            {text.whoReads} {asking.isKnown && (asking.to ? text.byEmail(asking.to) : text.here)}{' '}
            {asking.isAnonymous && asking.isKnown && text.anonymous}
          </p>
          <div role="alert">{wrong.all && <p className="notice notice--problem">{wrong.all}</p>}</div>
          <div className="doubts__do">
            <button type="button" className="button" onClick={onClose}>
              {text.cancel}
            </button>
            <button type="submit" className="button button--primary" aria-disabled={isSending || undefined}>
              {text.send}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

/** It takes the place of what was written. */
function Sent({ isTrial, to, children }: { isTrial: boolean; to: string | undefined; children: ReactNode }) {
  const { doubts: text } = useWords()
  const said = useRef<HTMLParagraphElement>(null)
  useEffect(() => said.current?.focus(), [])
  return (
    <div className="props">
      <p ref={said} className="doubts__sent" tabIndex={-1}>
        <strong>
          <Icon name="check" />
          {text.sent}
        </strong>{' '}
        {isTrial ? text.trial : to ? text.sentTo(to) : text.sentHere}
      </p>
      <div className="doubts__do">{children}</div>
    </div>
  )
}
