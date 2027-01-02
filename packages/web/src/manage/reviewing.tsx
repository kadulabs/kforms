import type { Amendment, Asked, ManagedSubmission, Reader, StateChange, StateMove } from '@kaduforms/api'
import {
  type Answers,
  canBeAmended,
  type Changed,
  isCalculated,
  type NamedState,
  type Question,
  questionsOf,
  type RequestState,
  stateName,
  type UsualState,
} from '@kaduforms/core'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useRevalidator } from 'react-router'
import { filesReceived, moveSubmission } from '../api.ts'
import { CheckProperty, PickProperty, TextProperty } from '../edit/fields.tsx'
import { focusField } from '../fill/page-step.tsx'
import { inboxAddress } from '../inbox/inbox-page.tsx'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { AskedList } from '../pages/asked-list.tsx'
import { Icon } from '../pages/parts.tsx'
import { type Stay, StateName, Stays } from '../pages/request-state.tsx'
import { isPast, shortDeadline } from '../when.ts'
import { Amend, AmendStart, beforeIt, fromNothing, type Start, toPutBack } from './amending.tsx'
import { AskBar, AskDialog, AskFor, type Asking, Before, WhatHasChanged } from './asking.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { useRequests } from './layout.tsx'
import { longest } from './giving.tsx'
import { type Filling, focusOnWrong, UnitField, UnitPart, useUnit } from './unit.tsx'
import { SavedTexts } from './saved-texts.tsx'

const text = messages.reviewing
/** The name of the only one in which it can be put, if its form gives it a name. */
const only = (states: NamedState[]) => (states.length === 1 ? states[0]!.label : undefined)

interface Props {
  submission: ManagedSubmission
  request: NonNullable<ManagedSubmission['request']>
  /** Where another submission is. */
  addressOf: (number: string) => string
  /** And where all of them are. */
  table: string
}

/** What somebody has sent to a request, to accept it or not, and what has been done with it. */
export function Reviewing({ submission, request, addressOf, table }: Props) {
  const { slug } = useManagedForm()
  const { number, submittedAt, changedAt, form, answers, nextPending } = submission
  const { state, next, changes, amendments, reader, email, isUnanswered } = request
  const { revalidate } = useRevalidator()
  const requests = useRequests()
  const isToDo = state.phase === 'open'
  /** Each one has a button, even if the form has several of them. */
  const kinds = [...new Set(next.map(({ kind }) => kind))]
  const nextOf = (kind: UsualState) => next.filter((each) => each.kind === kind)
  const [moving, setMoving] = useState<UsualState>()
  const [notice, setNotice] = useState<string>()
  /** It was not as it was being seen when it was going to be asked. */
  const [hasChanged, setHasChanged] = useState(false)
  const line = useRef<HTMLParagraphElement>(null)
  /** What has to be corrected, while it is being said. */
  const [asked, setAsked] = useState<Asked>()
  const [isAskedChecked, setIsAskedChecked] = useState(false)
  const filling = useUnit(submission)
  /** Nobody has to explain that it begins, if there is nothing to choose nor to fill in. */
  const isImmediate = (kind: UsualState) =>
    kind === 'reviewing' &&
    isToDo &&
    nextOf(kind).every(({ id, label }) => label === undefined && !filling.neededFor(id).some(filling.isBlank))
  /** Also what is proposed, if it is needed and nothing else is going to be asked. */
  const isToKeep = (kind: UsualState) =>
    filling.isDirty ||
    (filling.canSave && isImmediate(kind) && nextOf(kind).some(({ id }) => filling.neededFor(id).length > 0))
  const filesAt = filesReceived(slug, number)
  const questions = questionsOf(form.pages)
  const last = changes.at(-1)
  const isToCorrect = state.kind === 'correcting'
  const until = isToCorrect ? last?.until : undefined
  const isLate = until !== undefined && isPast(until)
  /** Without this one, that is also in them while somebody has to review it. */
  const inOtherForms = requests - (isToDo || isLate || isUnanswered ? 1 : 0)
  const before = beforeIt(changes, amendments)
  /** Something of it is being corrected by who reviews it, if it still can be. */
  const [amending, setAmending] = useState<Start>()
  const [isAmended, setIsAmended] = useState(false)
  const canAmend = canBeAmended(state)
  const isAmending = amending !== undefined && canAmend
  const amend = async (start: Start) => {
    // What the unit was writing is not seen meanwhile.
    if (filling.isDirty && !(await filling.save())) return
    setIsAmended(false)
    setNotice(undefined)
    flushSync(() => setAmending(start))
    const [first] = Object.keys(start.written)
    // The button that was pressed is no longer there.
    if (first === undefined)
      document.querySelector<HTMLElement>('.amend :is(input, select, textarea, button)')?.focus()
    else focusField(first)
  }
  const stopAmending = (isDone: boolean) => {
    flushSync(() => {
      setAmending(undefined)
      setIsAmended(isDone)
    })
    document.getElementById(isDone ? 'amended' : 'amend')?.focus()
  }

  /** It says what is wrong, if it has not been done because it is not as it was being seen. */
  const move = async (to: string, said?: Said | Asking) => {
    const isDone = await moveSubmission(slug, number, {
      state: to,
      from: state.id,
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
    // What was being written down may be why it is accepted, and who has sent it may read it.
    if (isToKeep(to) && !(await filling.save())) return
    if (to === 'correcting') {
      setIsAskedChecked(false)
      return setAsked(isToCorrect ? (last?.asked ?? {}) : {})
    }
    if (!isImmediate(to)) return setMoving(to)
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
    return before[id] && <Before question={question} before={before[id].before} filesAt={filesAt} />
  }
  const person = submission.person?.name
  return (
    <>
      {(changes.length > 0 || amendments.length > 0) && (
        <section className="block standing" aria-labelledby="standing">
          <h3 className="block__title" id="standing">
            {text.done}
          </h3>
          <Stays
            stays={[...staysOf(changes, submittedAt, reader), ...amendmentsOf(amendments)].map((stay) => {
              const back =
                canAmend && stay.corrected
                  ? toPutBack(questions, answers as Answers, stay.corrected as Changed)
                  : undefined
              return {
                ...stay,
                more: (
                  <>
                    {moreOf(stay, questions, filesAt)}
                    {back && (
                      <p className={asked || isAmending ? 'stay__do stay__do--away' : 'stay__do'}>
                        <button type="button" className="link-button" onClick={() => void amend(back)}>
                          {text.amending.putBack}
                        </button>
                      </p>
                    )}
                  </>
                ),
              }
            })}
          />
        </section>
      )}
      {isAmending ? (
        <Amend
          submission={submission}
          request={request}
          start={amending}
          filesAt={filesAt}
          table={table}
          onDone={() => stopAmending(true)}
          onCancel={() => stopAmending(false)}
        />
      ) : (
        <>
          {(canAmend || isAmended) && (
            <AmendStart
              isDone={isAmended}
              onStart={canAmend && !asked ? () => void amend(fromNothing) : undefined}
            />
          )}
          <AnswerPages
            form={form}
            answers={answers as Answers}
            submittedAt={submittedAt}
            filesAt={filesAt}
            notesOf={notesOf}
          />
          <UnitPart filling={filling} />
        </>
      )}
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
      {!asked && !isAmending && (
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
            {kinds.map((kind) => (
              <button
                key={kind}
                type="button"
                className={kind === 'accepted' && isToDo ? 'button button--primary' : 'button'}
                aria-haspopup={kind === 'correcting' || isImmediate(kind) ? undefined : 'dialog'}
                onClick={() => void press(kind)}
              >
                {text.move(kind, state, only(nextOf(kind)))}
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
          before={isToCorrect ? last : undefined}
          number={number}
          name={person}
          reader={reader}
          email={email}
          news={hasChanged ? text.changed(stateName(state), nextOf(moving).length > 0) : undefined}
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
          now={state}
          possible={nextOf(moving)}
          filling={filling}
          number={number}
          name={person}
          reader={reader}
          email={email}
          onMove={move}
          onClose={() => setMoving(undefined)}
        />
      )}
    </>
  )
}

type Done = Stay & Pick<StateChange, 'asked' | 'corrected'>

const amendmentsOf = (amendments: Amendment[]): Done[] =>
  amendments.map(({ at, by, reason, isEmailed, changed }) => ({
    action: text.amending.amended,
    at,
    message: reason,
    by: [by && (by.isYou ? text.you : by.name), isEmailed && text.isEmailed].filter(Boolean).join(' · '),
    corrected: changed,
  }))

/** The first one is how it arrived. */
const staysOf = (changes: StateChange[], submittedAt: string, reader: Reader): Done[] => [
  { state: { kind: 'received' as const }, at: submittedAt },
  ...changes.map(({ state, at, by, message, isTold, isEmailed, until, asked, corrected }) => ({
    state,
    at,
    message,
    by: [
      corrected || state.kind === 'withdrawn' ? text.sender : by && (by.isYou ? text.you : by.name),
      until && shortDeadline(new Date(until)),
      isEmailed && text.isEmailed,
    ]
      .filter(Boolean)
      .join(' · '),
    note: reader !== 'nobody' && !isTold ? text.onlyHere : undefined,
    saidBy: corrected || state.kind === 'withdrawn' ? text.senderMessage : undefined,
    ...(asked && { asked }),
    ...(corrected && { corrected }),
  })),
]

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
  /** In which one it is. It can change while this is open. */
  now: RequestState
  /** The ones of that kind in which it can be put now. */
  possible: RequestState[]
  /** What the unit fills in, that can be needed for it. */
  filling: Filling
  number: string
  /** The one of who has sent it. */
  name: string | undefined
  /** How who has sent it sees it. */
  reader: Reader
  /** Where it can be told that there is something new. */
  email: string | undefined
  /** It returns whether it has been done. */
  onMove: (to: string, said: Said) => Promise<boolean>
  onClose: () => void
}

/** What is going to be said of it. What is written stays here if somebody else has done something first. */
function MoveDialog(props: MoveProps) {
  const { to, now, possible, filling, number, name, reader, email, onMove, onClose } = props
  const isRead = reader !== 'nobody'
  const [message, setMessage] = useState('')
  const [isTold, setIsTold] = useState(isRead)
  const [isEmailed, setIsEmailed] = useState(email !== undefined)
  const [isMissing, setIsMissing] = useState(false)
  const [isChecked, setIsChecked] = useState(false)
  const [hasChanged, setHasChanged] = useState(false)
  // As they were the first time: what has been written and chosen is still there when it can no longer be done.
  const [then] = useState(now)
  const [states] = useState(possible)
  const [into, setInto] = useState(states[0]!.id)
  const isReason = states.some(({ needsReason }) => needsReason)
  const onlyOne = only(states)
  const action = text.move(to, then, onlyOne)
  const needed = filling.neededFor(into)
  const confirm = async () => {
    const isBlank = needed.some(filling.isBlank)
    const hasNoReason = isReason && !message.trim()
    if (isBlank || hasNoReason) {
      flushSync(() => {
        setIsChecked(isBlank)
        setIsMissing(hasNoReason)
      })
      if (isBlank) focusOnWrong('.confirm')
      else document.getElementById('message')!.focus()
      return
    }
    if (needed.length > 0 && filling.canSave && !(await filling.save('.confirm'))) return
    setHasChanged(!(await onMove(into, { message, isTold, isEmailed })))
  }
  return (
    <Confirm
      isForm
      title={text.ask(to, then, number, name)}
      detail={[
        then.phase === 'withdrawn' && text.wasWithdrawn,
        onlyOne && !action.includes(onlyOne) && text.willBe(onlyOne),
        text.isRead[reader],
      ]
        .filter(Boolean)
        .join(' ')}
      action={action}
      news={hasChanged ? text.changed(stateName(now), possible.length > 0) : filling.failed}
      onConfirm={confirm}
      onClose={onClose}
    >
      {states.length > 1 && (
        <PickProperty
          id="into"
          label={text.into}
          names={Object.fromEntries(states.map((state) => [state.id, stateName(state)]))}
          descriptions={Object.fromEntries(states.map(({ id, meaning }) => [id, meaning]))}
          value={into}
          onChange={(next) => {
            setInto(next)
            setIsChecked(false)
          }}
        />
      )}
      {needed.length > 0 && (
        <div className="needed" role="group" aria-labelledby="needed">
          <h3 className="needed__title" id="needed">
            {text.needed(stateName(states.find(({ id }) => id === into)!))}
          </h3>
          <div className="questions">
            {needed.map((question) => (
              <UnitField
                key={question.id}
                question={question}
                filling={filling}
                isNeeded
                isChecked={isChecked}
              />
            ))}
          </div>
        </div>
      )}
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
      <SavedTexts
        field="message"
        written={message}
        longest={longest}
        onWrite={(next) => {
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
