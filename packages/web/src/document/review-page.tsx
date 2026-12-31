import { type FormEvent, useRef, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { described, Property } from '../edit/fields.tsx'
import { useFocus } from '../edit/use-focus.ts'
import { useCreation, useOpenCollection } from '../manage/creation.ts'
import { usePerson } from '../manage/layout.tsx'
import { MayNotCreate } from '../manage/new-form.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { type Guess, type Kind, toForm, type Understood } from './guess.ts'

const text = messages.fromDocument.review

/** What goes with the address: the browser keeps it, also if the page is loaded again. */
export interface ToReview {
  name: string
  understood: Understood
}

const isToReview = (state: unknown): state is ToReview =>
  typeof state === 'object' && state !== null && 'understood' in state

/** What has been understood of a document, before it is a form. */
export function ReviewPage() {
  const { state } = useLocation() as { state: unknown }
  const { mayCreateForms } = usePerson()
  const { query } = useOpenCollection()
  if (!mayCreateForms) return <MayNotCreate />
  return isToReview(state) ? <Review {...state} /> : <Navigate to={`/manage/new${query}`} replace />
}

interface Item extends Guess {
  key: string
  /** Somebody has said that it is right, or what it is. */
  isSettled?: boolean
  isGone?: boolean
}
interface Section {
  title: string
  items: Item[]
}

/** In the order in which the editor offers them. */
const groups: [keyof typeof text.groups, Kind[]][] = [
  ['write', ['text', 'long-text', 'number', 'date', 'time']],
  ['choose', ['choice', 'choices', 'yes-no']],
  ['rate', ['rating', 'nps', 'matrix', 'ranking']],
  ['person', ['email', 'phone', 'web', 'identity', 'postcode', 'iban']],
  ['attach', ['file']],
  ['read', ['note']],
]

function Review({ name, understood }: ToReview) {
  const { query } = useOpenCollection()
  const institution = useInstitution()
  const title = useRef<HTMLInputElement>(null)
  const focus = useFocus()
  /** The last one that has been gone to, to go on from there. */
  const visited = useRef('')
  const [problem, setProblem] = useState<string>()
  const [sections, setSections] = useState<Section[]>(() =>
    understood.parts.map((part, at) => ({
      title: part.title,
      items: part.guesses.map((guess, index) => ({ ...guess, key: `${at}-${index}` })),
    })),
  )
  const { isCreating, create } = useCreation((what) => {
    setProblem(what)
    title.current?.focus()
  })

  const change = (key: string, changes: (item: Item) => Item) =>
    setSections((all) =>
      all.map((section) => ({
        ...section,
        items: section.items.map((item) => (item.key === key ? changes(item) : item)),
      })),
    )
  const settle = (key: string, kind?: Kind) =>
    change(key, (item) => ({ ...item, isSettled: true, ...(kind && { kind }) }))
  const remove = (key: string) => {
    focus(`back-${key}`)
    change(key, (item) => ({ ...item, isGone: true }))
  }
  const recover = (key: string) => {
    focus(`kind-${key}`)
    change(key, (item) => ({ ...item, isGone: false }))
  }

  const there = sections.flatMap(({ items }) => items).filter(({ isGone }) => !isGone)
  const questions = there.filter(({ kind }) => kind !== 'note')
  const numbers = new Map(questions.map(({ key }, at) => [key, at + 1]))
  const doubts = there.filter(({ doubt, isSettled }) => doubt && !isSettled)

  /** After the last one, the first one again. */
  const goToNext = () => {
    const order = there.map(({ key }) => key)
    const last = order.indexOf(visited.current)
    const next = doubts.find(({ key }) => order.indexOf(key) > last) ?? doubts[0]!
    visited.current = next.key
    document.getElementById(`guess-${next.key}`)?.focus()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setProblem(undefined)
    void create(() => {
      const written = title.current!.value.trim()
      if (!written) return { problem: messages.newForm.missing }
      const parts = sections.map((section) => ({
        title: section.title,
        guesses: section.items.filter(({ isGone }) => !isGone),
      }))
      return { form: toForm({ ...understood, title: written, parts }) }
    })
  }

  return (
    <main className="page page--list page--guesses">
      <title>{`${text.title} · ${institution}`}</title>
      <Link className="back" to={`/manage/new${query}`}>
        <Icon name="back" />
        {messages.newForm.title}
      </Link>
      <div className="sharing__intro">
        <h1 className="toolbar__title">{text.title}</h1>
        <p className="page__text">{text.intro(name)}</p>
      </div>
      <form className="guesses" noValidate onSubmit={submit}>
        <div className="block block--short">
          <div className="guesses__title">
            <Property id="title" label={messages.newForm.name} problem={problem}>
              <input
                {...described({ id: 'title', problem })}
                ref={title}
                className="input"
                type="text"
                maxLength={500}
                autoComplete="off"
                defaultValue={understood.title}
                required
              />
            </Property>
            {understood.description && (
              <p className="guess__more guesses__description">{understood.description}</p>
            )}
          </div>
        </div>
        {sections.map((section, at) => (
          <section
            // Neither the order nor how many there are changes.
            // oxlint-disable-next-line react/no-array-index-key -- They have nothing else, and they stay where they are.
            key={at}
            className="block block--short"
            {...(section.title ? { 'aria-labelledby': `part-${at}` } : { 'aria-label': text.untitledPart })}
          >
            {section.title && (
              <h2 className="block__title" id={`part-${at}`}>
                {section.title}
              </h2>
            )}
            <ol>
              {section.items.map((item) =>
                item.isGone ? (
                  <li key={item.key} className="guess guess--gone">
                    <p>{text.gone(short(item))}</p>
                    <button
                      type="button"
                      className="link-button"
                      id={`back-${item.key}`}
                      onClick={() => recover(item.key)}
                    >
                      {text.recover}
                      <span className="visually-hidden"> {quoted(item)}</span>
                    </button>
                  </li>
                ) : (
                  <GuessLine
                    key={item.key}
                    item={item}
                    number={numbers.get(item.key)}
                    onKind={(kind) => settle(item.key, kind)}
                    onRight={() => {
                      focus(`kind-${item.key}`)
                      settle(item.key)
                    }}
                    onRemove={() => remove(item.key)}
                  />
                ),
              )}
            </ol>
          </section>
        ))}
        <div className="guesses__do">
          <p role="status">
            <strong>{text.questions(questions.length)}</strong>. {text.left(doubts.length)}
          </p>
          {doubts[0] && (
            <button type="button" className="link-button" onClick={goToNext}>
              {text.next}
              <Icon name="down" />
            </button>
          )}
          <button type="submit" className="button button--primary" aria-disabled={isCreating || undefined}>
            {isCreating ? messages.newForm.creating : messages.newForm.create}
            <span className="visually-hidden"> {text.theForm}</span>
          </button>
        </div>
      </form>
    </main>
  )
}

const longest = 60
const short = ({ label }: Guess) =>
  label.length > longest ? `${label.slice(0, longest).trimEnd()}…` : label || text.untitled
const quoted = (guess: Guess) => `«${short(guess)}»`

interface LineProps {
  item: Item
  number: number | undefined
  onKind: (kind: Kind) => void
  onRight: () => void
  onRemove: () => void
}

function GuessLine({ item, number, onKind, onRight, onRemove }: LineProps) {
  const { key, kind, label, isRequired } = item
  const doubt = item.isSettled ? undefined : item.doubt
  const doubtId = `doubt-${key}`
  return (
    <li
      className={`guess${kind === 'note' ? ' guess--text' : ''}${doubt ? ' guess--doubt' : ''}`}
      {...(doubt && { id: `guess-${key}`, tabIndex: -1 })}
    >
      <span className="guess__number">{number}</span>
      <div className="guess__what">
        <p className="guess__title">
          {label || <span className="untitled">{text.untitled}</span>}
          {isRequired && kind !== 'note' && (
            <>
              {'\u00A0'}
              <span className="question__required" aria-hidden="true">
                *
              </span>
              <span className="visually-hidden">{text.required}</span>
            </>
          )}
        </p>
        <Details item={item} />
      </div>
      {doubt && (
        <div className="guess__doubt">
          <p id={doubtId}>
            <Icon name="doubt" />
            <span>{text.doubts[doubt]}</span>
          </p>
          <button type="button" className="link-button" onClick={onRight}>
            {text.right}
            <span className="visually-hidden"> {text.rightFor(quoted(item))}</span>
          </button>
        </div>
      )}
      <select
        className="input guess__type"
        id={`kind-${key}`}
        aria-label={text.kindOf(quoted(item))}
        aria-describedby={doubt && doubtId}
        value={kind}
        onChange={({ target }) => onKind(target.value as Kind)}
      >
        {groups.map(([group, own]) => (
          <optgroup key={group} label={text.groups[group]}>
            {own.map((each) => (
              <option key={each} value={each}>
                {text.kinds[each]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <button
        type="button"
        className="icon-button"
        title={text.remove}
        aria-label={`${text.remove} ${quoted(item)}`}
        onClick={onRemove}
      >
        <Icon name="remove" />
      </button>
    </li>
  )
}

/** What the document says besides the question, and is going to be in it. */
function Details({ item: { kind, help, options = [], rows = [], scale } }: { item: Item }) {
  const labels = options.map(({ label, asksWhich }) => (asksWhich ? text.other(label) : label))
  const hasOptions = kind === 'choice' || kind === 'choices' || kind === 'ranking'
  return (
    <>
      {help && kind !== 'note' && <p className="guess__more">{help}</p>}
      {hasOptions &&
        (labels.length > 0 ? <List labels={labels} /> : <p className="guess__more">{text.noOptions}</p>)}
      {kind === 'matrix' && (
        <>
          <List name={text.rows} labels={rows} />
          <List name={text.answers} labels={labels} />
        </>
      )}
      {(kind === 'number' || kind === 'rating') && scale && (
        <p className="guess__more">{text.scale(scale)}</p>
      )}
    </>
  )
}

/** One after another, as in a sentence. */
const List = ({ name, labels }: { name?: string; labels: string[] }) =>
  labels.length > 0 && (
    <ul className="guess__more">
      {labels.map((label, at) => (
        <li key={label}>{at === 0 && name ? `${name} ${label}` : label}</li>
      ))}
    </ul>
  )
