import type { Asked, ManagedSubmission, Reader, StateChange, StateMove } from '@kaduforms/api'
import {
  type Answers,
  isCalculated,
  type Phase,
  type Question,
  questionsOf,
  type UsualState,
  wordsOf,
} from '@kaduforms/core'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useRevalidator } from 'react-router'
import { filesReceived, moveSubmission } from '../api.ts'
import { CheckProperty, TextProperty } from '../edit/fields.tsx'
import { inboxAddress } from '../inbox/inbox-page.tsx'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { AskedList } from '../pages/asked-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { type Stay, StateName, Stays } from '../pages/request-state.tsx'
import { isPast, shortDeadline } from '../when.ts'
import { AskBar, AskDialog, AskFor, type Asking, Before, WhatHasChanged } from './asking.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { useRequests } from './layout.tsx'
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
  const requests = useRequests()
  const isToDo = phase === 'open'
  const [moving, setMoving] = useState<UsualState>()
  const [notice, setNotice] = useState<string>()
  /** It was not as it was being seen when it was going to be asked. */
  const [hasChanged, setHasChanged] = useState(false)
  const line = useRef<HTMLParagraphElement>(null)
  /** What has to be corrected, while it is being said. */
  const [asked, setAsked] = useState<Asked>()
  const [isAskedChecked, setIsAskedChecked] = useState(false)
  const filesAt = filesReceived(slug, number)
  const questions = questionsOf(form.pages)
  const last = changes.at(-1)
  const until = state === 'correcting' ? last?.until : undefined
  const isLate = until !== undefined && isPast(until)
  /** Without this one, that is also in them while somebody has to review it. */
  const inOtherForms = requests - (isToDo || isLate ? 1 : 0)
  /** What there was before it was corrected the last time. */
  const corrected = changes.findLast((change) => change.corrected)?.corrected

  /** It says what is wrong, if it has not been done because it is not as it was being seen. */
  const move = async (to: UsualState, said?: Said | Asking) => {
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
      setAsked(undefined)
    })
    line.current?.focus()
    return true
  }
  const press = async (to: UsualState) => {
    if (to === 'correcting') {
      setIsAskedChecked(false)
      return setAsked(state === 'correcting' ? (last?.asked ?? {}) : {})
    }
    // Nobody has to explain that it begins.
    if (to !== 'reviewing' || phase !== 'open') return setMoving(to)
    try {
      if (!(await move(to))) setNotice(text.hasChanged)
    } catch {
      setNotice(messages.confirm.failed)
    }
  }
  const notesOf = (question: Question) => {
    const { id } = question
    if (asked)
      // Nobody writes what is calculated.
      return isCalculated(question) ? undefined : (
        <AskFor
          question={question}
          isBlank={answers[id] === undefined}
          why={asked[id]}
          isChecked={isAskedChecked}
          onChange={(why) => {
            const { [id]: _before, ...others } = asked
            setAsked(why === undefined ? others : { ...others, [id]: why })
          }}
        />
      )
    return corrected?.[id] && <Before question={question} before={corrected[id].before} filesAt={filesAt} />
  }
  const person = submission.person?.name
  return (
    <>
      {changes.length > 0 && (
        <section className="block standing" aria-labelledby="standing">
          <h3 className="block__title" id="standing">
            {text.done}
          </h3>
          <Stays
            stays={staysOf(changes, submittedAt, reader).map((stay) => ({
              ...stay,
              more: moreOf(stay, questions, filesAt),
            }))}
          />
        </section>
      )}
      <AnswerPages
        form={form}
        answers={answers as Answers}
        submittedAt={submittedAt}
        filesAt={filesAt}
        notesOf={notesOf}
      />
      {asked && (
        <AskBar
          asked={asked}
          onCheck={() => setIsAskedChecked(true)}
          onNext={() => setMoving('correcting')}
          onCancel={() => {
            flushSync(() => setAsked(undefined))
            line.current?.focus()
          }}
        />
      )}
      {!asked && (
        <div className="picked picked--state" role="group" aria-label={text.state}>
          <p role="status" className="picked__state" ref={line} tabIndex={-1}>
            <StateName state={state} />
            {until && (
              <span className="picked__until">{isLate ? text.isLate : shortDeadline(new Date(until))}</span>
            )}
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
                className={id === 'accepted' && isToDo ? 'button button--primary' : 'button'}
                aria-haspopup={
                  id === 'correcting' || (id === 'reviewing' && phase === 'open') ? undefined : 'dialog'
                }
                onClick={() => void press(id)}
              >
                {text.move(id, phase)}
              </button>
            ))}
            {nextPending ? (
              <Link
                className={isToDo ? 'button picked__next' : 'button button--primary picked__next'}
                to={addressOf(nextPending)}
              >
                {text.next}
                <Icon name="right" />
              </Link>
            ) : (
              <>
                <p className="picked__hint">{isToDo ? text.isLast : text.noneLeft}</p>
                {inOtherForms > 0 && (
                  <Link
                    className={isToDo ? 'button picked__next' : 'button button--primary picked__next'}
                    to={inboxAddress()}
                  >
                    {messages.inbox.others}
                    <Icon name="right" />
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {moving === 'correcting' && asked && (
        <AskDialog
          form={form}
          asked={asked}
          before={state === 'correcting' ? last : undefined}
          number={number}
          name={person}
          reader={reader}
          email={email}
          news={
            hasChanged
              ? text.changed(
                  nameOf(state),
                  next.some(({ id }) => id === moving),
                )
              : undefined
          }
          onAsk={async (asking) => setHasChanged(!(await move(moving, asking)))}
          onClose={() => {
            setMoving(undefined)
            setHasChanged(false)
          }}
        />
      )}
      {moving && moving !== 'correcting' && (
        <MoveDialog
          to={moving}
          from={phase}
          now={state}
          number={number}
          name={person}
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

type Done = Stay & Pick<StateChange, 'asked' | 'corrected'>

/** From the last one. The first one is how it arrived. */
const staysOf = (changes: StateChange[], submittedAt: string, reader: Reader): Done[] =>
  [
    { state: 'received' as const, at: submittedAt },
    ...changes.map(({ state, at, by, message, isTold, isEmailed, until, asked, corrected }) => ({
      state,
      at,
      message,
      by: [
        corrected || state === 'withdrawn' ? text.sender : by && (by.isYou ? text.you : by.name),
        until && shortDeadline(new Date(until)),
        isEmailed && text.isEmailed,
      ]
        .filter(Boolean)
        .join(' · '),
      note: reader !== 'nobody' && !isTold ? text.onlyHere : undefined,
      saidBy: corrected || state === 'withdrawn' ? text.senderMessage : undefined,
      ...(asked && { asked }),
      ...(corrected && { corrected }),
    })),
  ].toReversed()

/** What was asked, or what has been corrected. */
const moreOf = ({ asked, corrected }: Done, questions: Question[], filesAt: string) =>
  corrected ? (
    <WhatHasChanged corrected={corrected} questions={questions} filesAt={filesAt} />
  ) : (
    asked && <AskedList asked={asked} questions={questions} />
  )

/** What goes with it. */
type Said = Required<Pick<StateMove, 'message' | 'isTold' | 'isEmailed'>>

interface MoveProps {
  to: UsualState
  from: Phase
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
  from,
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
  const [phaseThen] = useState(from)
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
      title={text.ask(to, phaseThen, number, name)}
      detail={`${phaseThen === 'withdrawn' ? `${text.wasWithdrawn} ` : ''}${text.isRead[reader]}`}
      action={text.move(to, phaseThen)}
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
