import type { ManagedSubmission, Reader, StateChange, StateMove } from '@kaduforms/api'
import { type Answers, type UsualState, wordsOf } from '@kaduforms/core'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useRevalidator } from 'react-router'
import { filesReceived, moveSubmission } from '../api.ts'
import { CheckProperty, TextProperty } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { type Stay, StateName, Stays } from '../pages/request-state.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { longest } from './giving.tsx'

const text = messages.reviewing
const nameOf = (state: UsualState) => wordsOf().states[state].name

interface Props {
  submission: ManagedSubmission
  request: NonNullable<ManagedSubmission['request']>
  /** Where another submission is. */
  addressOf: (number: string) => string
}

/** What somebody has sent to a request, to accept it or not, and what has been done with it. */
export function Reviewing({ submission, request, addressOf }: Props) {
  const { slug } = useManagedForm()
  const { number, submittedAt, changedAt, form, answers, nextPending } = submission
  const { state, phase, next, changes, reader, email } = request
  const { revalidate } = useRevalidator()
  const [moving, setMoving] = useState<UsualState>()
  const [notice, setNotice] = useState<string>()
  const line = useRef<HTMLParagraphElement>(null)

  /** It says what is wrong, if it has not been done because it is not as it was being seen. */
  const move = async (to: UsualState, said?: Said) => {
    const isDone = await moveSubmission(slug, number, {
      state: to,
      from: state,
      ...(changedAt && { changedAt }),
      ...said,
    })
    await revalidate()
    if (!isDone) return false
    // What was pressed is no longer there.
    flushSync(() => {
      setMoving(undefined)
      setNotice(undefined)
    })
    line.current?.focus()
    return true
  }
  const press = async (to: UsualState) => {
    // Nobody has to explain that it begins.
    if (to !== 'reviewing' || phase !== 'open') return setMoving(to)
    try {
      if (!(await move(to))) setNotice(text.hasChanged)
    } catch {
      setNotice(messages.confirm.failed)
    }
  }
  return (
    <>
      {changes.length > 0 && (
        <section className="block standing" aria-labelledby="standing">
          <h3 className="block__title" id="standing">
            {text.done}
          </h3>
          <Stays stays={staysOf(changes, submittedAt, reader)} />
        </section>
      )}
      <AnswerPages
        form={form}
        answers={answers as Answers}
        submittedAt={submittedAt}
        filesAt={filesReceived(slug, number)}
      />
      <div className="picked picked--state" role="group" aria-label={text.state}>
        <p role="status" ref={line} tabIndex={-1}>
          <StateName state={state} />
        </p>
        {notice && (
          <p className="picked__failed" role="alert">
            {notice}
          </p>
        )}
        <div className="picked__do">
          {next.map(({ id }) => (
            <button
              key={id}
              type="button"
              className={id === 'accepted' ? 'button button--primary' : 'button'}
              aria-haspopup={id === 'reviewing' && phase === 'open' ? undefined : 'dialog'}
              onClick={() => void press(id)}
            >
              {text.move(id, phase === 'open')}
            </button>
          ))}
          {nextPending ? (
            <Link
              className={phase === 'open' ? 'button picked__next' : 'button button--primary picked__next'}
              to={addressOf(nextPending)}
            >
              {text.next}
              <Icon name="right" />
            </Link>
          ) : (
            <p className="picked__hint">{phase === 'open' ? text.isLast : text.noneLeft}</p>
          )}
        </div>
      </div>
      {moving && (
        <MoveDialog
          to={moving}
          now={state}
          number={number}
          name={submission.person?.name}
          reader={reader}
          email={email}
          canMove={next.some(({ id }) => id === moving)}
          needsReason={next.some(({ id, needsReason }) => id === moving && needsReason)}
          onMove={(said) => move(moving, said)}
          onClose={() => setMoving(undefined)}
        />
      )}
    </>
  )
}

/** From the last one. The first one is how it arrived. */
const staysOf = (changes: StateChange[], submittedAt: string, reader: Reader): Stay[] =>
  [
    { state: 'received' as const, at: submittedAt },
    ...changes.map(({ state, at, by, message, isTold, isEmailed }) => ({
      state,
      at,
      message,
      by: [by && (by.isYou ? text.you : by.name), isEmailed && text.isEmailed].filter(Boolean).join(' · '),
      note: reader !== 'nobody' && !isTold ? text.onlyHere : undefined,
    })),
  ].toReversed()

/** What goes with it. */
type Said = Required<Pick<StateMove, 'message' | 'isTold' | 'isEmailed'>>

interface MoveProps {
  to: UsualState
  /** In which one it is. It can change while this is open. */
  now: UsualState
  number: string
  /** The one of who has sent it. */
  name: string | undefined
  /** How who has sent it sees it. */
  reader: Reader
  /** Where it can be told that there is something new. */
  email: string | undefined
  /** From the one in which it is now. */
  canMove: boolean
  needsReason: boolean
  /** It returns whether it has been done. */
  onMove: (said: Said) => Promise<boolean>
  onClose: () => void
}

/** What is going to be said of it. What is written stays here if somebody else has done something first. */
function MoveDialog({
  to,
  now,
  number,
  name,
  reader,
  email,
  canMove,
  needsReason,
  onMove,
  onClose,
}: MoveProps) {
  const isRead = reader !== 'nobody'
  const [message, setMessage] = useState('')
  const [isTold, setIsTold] = useState(isRead)
  const [isEmailed, setIsEmailed] = useState(email !== undefined)
  const [isMissing, setIsMissing] = useState(false)
  const [hasChanged, setHasChanged] = useState(false)
  // The first time that it was seen: a reason is still a reason when it can no longer be given.
  const [isReason] = useState(needsReason)
  const confirm = async () => {
    if (isReason && !message.trim()) {
      setIsMissing(true)
      document.getElementById('message')!.focus()
      return
    }
    setHasChanged(!(await onMove({ message, isTold, isEmailed })))
  }
  return (
    <Confirm
      isForm
      title={text.ask(to, number, name)}
      detail={text.isRead[reader]}
      action={text.move(to, to !== 'reviewing')}
      news={hasChanged ? text.changed(nameOf(now), canMove) : undefined}
      onConfirm={confirm}
      onClose={onClose}
    >
      <TextProperty
        id="message"
        label={isReason ? text.why : text.comment}
        {...(isReason && { help: isRead ? text.whyHelp : text.whyHelpAlone })}
        isRequired={isReason}
        problem={isMissing ? text.missing : undefined}
        rows={3}
        isLong
        maxLength={longest}
        value={message}
        onChange={(next) => {
          setMessage(next)
          setIsMissing(false)
        }}
      />
      {!isReason && isRead && (
        <CheckProperty label={text.tell} help={text.tellHelp} isChecked={isTold} onChange={setIsTold} />
      )}
      {email && (
        <CheckProperty
          label={text.email}
          help={text.emailHelp(email)}
          isChecked={isEmailed}
          onChange={setIsEmailed}
        />
      )}
    </Confirm>
  )
}
