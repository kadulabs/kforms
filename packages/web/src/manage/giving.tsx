import type { Mark } from '@kaduforms/api'
import { formatNumber, type Question, type QuestionScore } from '@kaduforms/core'
import { type KeyboardEvent, type RefObject, useState } from 'react'
import { flushSync } from 'react-dom'
import { described, useNumber } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import type { Marking } from './marking.ts'

// What a person gives to an answer, and what it says of it.

const text = messages.correcting
const fieldOf = (id: string) => `give-${id}`
export const longest = 2000

/** The points of an answer are ready to be written over. */
export function goTo(answer: string) {
  const field = document.getElementById(fieldOf(answer)) as HTMLInputElement | null
  field?.focus()
  field?.select()
}

/** With Enter, to the points of the next answer, and after the last one, to what comes next. With Shift, back. */
export function moveOn(event: KeyboardEvent, place: RefObject<HTMLElement | null>) {
  const { key, shiftKey, target } = event
  if (key !== 'Enter' || !(target instanceof HTMLInputElement) || !target.id.startsWith(fieldOf(''))) return
  event.preventDefault()
  const all = [...place.current!.querySelectorAll<HTMLElement>('.give__own .input, .picked__next')]
  const next = all[all.indexOf(target) + (shiftKey ? -1 : 1)]
  next?.focus()
  if (next instanceof HTMLInputElement) next.select()
}

interface GivingProps {
  /** In `marking`. */
  id: string
  /** What the answer is called. */
  label: string
  mark: QuestionScore
  /** The points that it has by itself. Nothing if a person has to say them. */
  own: number | undefined
  marking: Marking
}

/** None, half and all of them with a click; any other, written. */
export function Points({ id, label, mark, own, marking: { give, keep } }: GivingProps) {
  const { points, of } = mark
  // While it is blank, to write another one, it does not go back to the ones that it has by itself.
  const [isBlank, setIsBlank] = useState(false)
  const { input, problem } = useNumber({
    value: isBlank ? undefined : points,
    min: 0,
    max: of,
    hasDecimals: true,
    mostDecimals: 2,
    onChange: (next) => {
      setIsBlank(next === undefined)
      give(id, next === undefined || next === own ? null : next, true)
    },
  })
  const field = fieldOf(id)
  const quick = [...new Set([0, Number((of / 2).toFixed(2)), of])]
  return (
    <div className={own === undefined ? 'give give--quick' : 'give'}>
      {own === undefined && (
        <div className="quick" role="radiogroup" aria-label={text.choosePoints(label)}>
          {quick.map((value) => (
            <label key={value} className="quick__one">
              <input
                type="radio"
                name={`quick-${id}`}
                checked={points === value}
                onChange={() => give(id, value)}
              />
              <span>{formatNumber(value)}</span>
            </label>
          ))}
        </div>
      )}
      <span className="give__own">
        <input
          {...described({ id: field, problem })}
          {...input}
          aria-label={text.pointsOf(label, formatNumber(of))}
          onBlur={() => {
            setIsBlank(false)
            keep()
          }}
        />
        <span aria-hidden="true">{text.most(formatNumber(of))}</span>
      </span>
      {problem && (
        <p className="question__error give__problem" id={`${field}-problem`}>
          <Icon name="alert" />
          <span>
            <span className="visually-hidden">{messages.fill.error}</span> {problem}
          </span>
        </p>
      )}
    </div>
  )
}

/** Who has given its points, if they are not the ones that it had by itself, or if it was another person. */
export function GivenBy({
  id,
  own,
  said,
  marking: { give },
}: Omit<GivingProps, 'mark' | 'label'> & { said: Mark | undefined }) {
  if (said?.points === undefined) return null
  const { givenBy } = said
  const who = givenBy && (givenBy.isYou ? 'you' : givenBy.name)
  if (own === undefined)
    return (
      who &&
      who !== 'you' && (
        <p className="result__by">
          <Icon name="person" />
          <span>{text.correctedBy(who)}</span>
        </p>
      )
    )
  const before = formatNumber(own)
  const goBack = () => {
    // The button goes away.
    document.getElementById(fieldOf(id))?.focus()
    give(id, null)
  }
  return (
    <p className="result__by">
      <Icon name="person" />
      <span>
        {who === 'you' ? text.changedByYou(before) : text.changedBy(who, before)}{' '}
        <button type="button" className="link-button" onClick={goBack}>
          {text.goBackTo(before)}
        </button>
      </span>
    </p>
  )
}

interface CommentProps extends Pick<GivingProps, 'id' | 'label' | 'marking'> {
  said: string | undefined
}

/** What is said of an answer. */
export function Comment({ id, label, said, marking: { say, keep } }: CommentProps) {
  // It stays although it is blank: under it are the points that somebody is going to press.
  const [isOpen, setIsOpen] = useState(Boolean(said))
  const field = `say-${id}`
  const open = () => {
    flushSync(() => setIsOpen(true))
    document.getElementById(field)?.focus()
  }
  return isOpen ? (
    <textarea
      id={field}
      className="input give__comment"
      rows={1}
      maxLength={longest}
      aria-label={text.commentOn(label)}
      value={said ?? ''}
      onChange={({ target }) => say(id, target.value)}
      onBlur={keep}
    />
  ) : (
    <button type="button" className="link-button give__add" onClick={open}>
      {text.addComment}
      <span className="visually-hidden"> {text.toAnswer(label)}</span>
    </button>
  )
}

/** What to look at to correct it. */
export const Guide = ({ question }: { question: Question }) => {
  const key = 'answerKey' in question ? question.answerKey : undefined
  const guide = key && 'guide' in key ? key.guide : undefined
  return (
    guide && (
      <p className="result__says">
        <b>{text.guide}</b> {guide}
      </p>
    )
  )
}

/** Whether what has been said is kept. */
export function MarkingState({ marking: { status, keep } }: { marking: Marking }) {
  return (
    <>
      <p className={`save-state save-state--${status ?? 'saved'}`} role="status">
        {(status === 'saving' || status === 'saved') && (
          <>
            <Icon name="saved" />
            {messages.edit[status]}
          </>
        )}
      </p>
      <div role="alert">
        {status === 'failed' && (
          <p className="picked__failed">
            {text.failed}{' '}
            <button type="button" className="link-button" onClick={keep}>
              {text.tryAgain}
            </button>
          </p>
        )}
      </div>
    </>
  )
}
