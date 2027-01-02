import type { Asked, Reader, StateChange } from '@kaduforms/api'
import { type Answers, dayIn, type Question, questionsOf, type Form } from '@kaduforms/core'
import { useState } from 'react'
import { CheckProperty, DateProperty, TextProperty } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { AnswerValue } from '../pages/answer-list.tsx'
import { AskedList } from '../pages/asked-list.tsx'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { afterWorkingDays } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { longest } from './giving.tsx'
import { SavedTexts } from './saved-texts.tsx'

// To ask who has sent a request to correct something of it, and to see what it has changed.

const text = messages.reviewing.asking
const fieldOf = (id: string) => `ask-${id}`

/** What a procedure usually gives. */
const usualDays = 10

interface AskForProps {
  question: Question
  /** It has not been answered. */
  isBlank: boolean
  /** Nothing if it does not have to be corrected. */
  why: string | undefined
  /** It is time to say that it is blank. */
  isChecked: boolean
  /** Without a reason, it does not have to be corrected any more. */
  onChange: (why: string | undefined) => void
}

/** Under an answer, to ask for it to be corrected. */
export function AskFor({ question, isBlank, why, isChecked, onChange }: AskForProps) {
  const { label, type } = question
  const id = fieldOf(question.id)
  const [isNew, setIsNew] = useState(false)
  const of = <span className="visually-hidden">{text.of(label)}</span>
  if (why === undefined)
    return (
      <button
        type="button"
        id={id}
        className="link-button mend__mark"
        onClick={() => {
          setIsNew(true)
          onChange('')
        }}
      >
        <Icon name="pencil" />
        {text.mark}
        {of}
      </button>
    )
  const usual = isBlank
    ? text.usual.blank
    : type === 'file' || type === 'table' || type === 'text'
      ? text.usual[type]
      : text.usual.other
  const isMissing = isChecked && !why.trim()
  return (
    <div className="mend">
      <label className="mend__label" htmlFor={id}>
        {text.why}
        {of}
      </label>
      <textarea
        id={id}
        className="input"
        rows={2}
        maxLength={longest}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- The button that was pressed is no longer there, and this is in its place.
        autoFocus={isNew}
        aria-invalid={isMissing || undefined}
        aria-describedby={isMissing ? `${id}-problem` : undefined}
        value={why}
        onChange={({ target }) => onChange(target.value)}
      />
      {isMissing && (
        <p className="question__error" id={`${id}-problem`}>
          <Icon name="alert" />
          <span>{text.blank}</span>
        </p>
      )}
      <div className="mend__do">
        {!why.trim() &&
          usual.map((reason) => (
            <button
              key={reason}
              type="button"
              className="mend__usual"
              onClick={() => {
                document.getElementById(id)?.focus()
                onChange(reason)
              }}
            >
              {reason}
            </button>
          ))}
        <button
          type="button"
          className="link-button mend__unmark"
          onClick={() => {
            onChange(undefined)
            // The button to mark it is in its place.
            requestAnimationFrame(() => document.getElementById(id)?.focus())
          }}
        >
          {text.unmark}
          {of}
        </button>
      </div>
    </div>
  )
}

interface BarProps {
  asked: Asked
  /** To say what is blank, or to go on. */
  onCheck: () => void
  onNext: () => void
  onCancel: () => void
}

/** How many have been marked, always in sight. */
export function AskBar({ asked, onCheck, onNext, onCancel }: BarProps) {
  const marked = Object.keys(asked).length
  const goOn = () => {
    const blank = Object.keys(asked).find((id) => !asked[id]!.trim())
    if (blank === undefined) return onNext()
    onCheck()
    document.getElementById(fieldOf(blank))?.focus()
  }
  return (
    <div className="picked picked--state" role="group" aria-label={text.why}>
      <p role="status">
        <strong>{text.count(marked)}</strong>
      </p>
      <p className="picked__hint">{text.start}</p>
      <div className="picked__do">
        <button type="button" className="button" onClick={onCancel}>
          {text.cancel}
        </button>
        <button type="button" className="button button--primary" aria-haspopup="dialog" onClick={goOn}>
          {text.goOn}
        </button>
      </div>
    </div>
  )
}

/** What goes with what is asked. */
export interface Asking {
  asked: Asked
  message: string
  until: string
  isEmailed: boolean
}

interface AskDialogProps {
  form: Form
  asked: Asked
  /** What had been asked before, if it is changed. */
  before: StateChange | undefined
  number: string
  name: string | undefined
  reader: Reader
  email: string | undefined
  /** Somebody else has done something with it meanwhile. */
  news: string | undefined
  onAsk: (asking: Asking) => Promise<void>
  onClose: () => void
}

/** The last thing: until when, and what else there is to say. */
export function AskDialog({
  form,
  asked,
  before,
  number,
  name,
  reader,
  email,
  news,
  onAsk,
  onClose,
}: AskDialogProps) {
  const { timeZone } = useInstallation()
  const [today] = useState(() => dayIn(timeZone, new Date()))
  const [until, setUntil] = useState<string | undefined>(() => {
    const last = before?.until && dayIn(timeZone, new Date(before.until))
    return last && last >= today ? last : afterWorkingDays(today, usualDays)
  })
  const [message, setMessage] = useState(before?.message ?? '')
  const [isEmailed, setIsEmailed] = useState(email !== undefined)
  const [isChecked, setIsChecked] = useState(false)
  const needsMessage = Object.keys(asked).length === 0
  const isBadDay = !until || until < today || until > aYearAfter(today)
  const isMissing = needsMessage && !message.trim()
  const ask = async () => {
    if (isBadDay || isMissing) {
      setIsChecked(true)
      document.getElementById(isBadDay ? 'until' : 'message')?.focus()
      return
    }
    await onAsk({ asked, message, until, isEmailed })
  }
  return (
    <Confirm
      isForm
      title={text.title(number, name)}
      detail={messages.reviewing.isRead[reader]}
      action={text.action}
      news={news}
      onConfirm={ask}
      onClose={onClose}
    >
      <AskedList asked={asked} questions={questionsOf(form.pages)} />
      <DateProperty
        id="until"
        label={text.until}
        help={text.untilHelp}
        problem={isChecked && isBadDay ? text.badUntil : undefined}
        value={until}
        onChange={setUntil}
      />
      <TextProperty
        id="message"
        label={needsMessage ? text.onlyMessage : text.message}
        help={text.messageHelp}
        isRequired={needsMessage}
        problem={isChecked && isMissing ? text.blank : undefined}
        rows={3}
        isLong
        maxLength={longest}
        value={message}
        onChange={setMessage}
      />
      <SavedTexts field="message" written={message} longest={longest} onWrite={setMessage} />
      {email && (
        <CheckProperty
          label={messages.reviewing.email}
          help={text.emailHelp(email)}
          isChecked={isEmailed}
          onChange={setIsEmailed}
        />
      )}
    </Confirm>
  )
}
const aYearAfter = (day: string) => `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`

type Corrected = NonNullable<StateChange['corrected']>
const ofCorrected = messages.reviewing.corrected

/** Under an answer that has been corrected, what there was. */
export function Before({
  question,
  before,
  filesAt,
}: {
  question: Question
  before: unknown
  filesAt: string
}) {
  return (
    <div className="was">
      <p className="was__label">{ofCorrected.before}</p>
      <div>
        <AnswerValue question={question} answer={before as Answers[string]} filesAt={filesAt} />
      </div>
    </div>
  )
}

interface ChangedProps {
  corrected: Corrected
  questions: Question[]
  filesAt: string
}

/** Which ones have changed, with what there was and what there is after. */
export function WhatHasChanged({ corrected, questions, filesAt }: ChangedProps) {
  const changed = questions.filter(({ id }) => corrected[id])
  if (changed.length === 0) return <p>{ofCorrected.nothing}</p>
  return (
    <details className="corrected">
      <summary>{ofCorrected.changed(changed.map(({ label }) => label).join(', '))}</summary>
      <ChangedList corrected={corrected} questions={questions} filesAt={filesAt} />
    </details>
  )
}

/** The same, open. */
export const ChangedList = ({ corrected, questions, filesAt }: ChangedProps) => (
  <dl className="corrected__list">
    {questions
      .filter(({ id }) => corrected[id])
      .map((question) => (
        <div key={question.id}>
          <dt>{question.label}</dt>
          {(['before', 'after'] as const).map((when) => (
            <dd key={when} className="was">
              <p className="was__label">{ofCorrected[when]}</p>
              <div>
                <AnswerValue
                  question={question}
                  answer={corrected[question.id]![when] as Answers[string]}
                  filesAt={filesAt}
                />
              </div>
            </dd>
          ))}
        </div>
      ))}
  </dl>
)
