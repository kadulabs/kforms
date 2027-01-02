import type { ManagedSubmission, Team } from '@kaduforms/api'
import {
  answerLines,
  type Answers,
  checkAnswer,
  checkPage,
  type Form,
  isCalculated,
  isNeededFor,
  isSame,
  onDay,
  type Question,
  questionsOf,
  teamWith,
} from '@kaduforms/core'
import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRevalidator } from 'react-router'
import { fillIn } from '../api.ts'
import { nameOf, statesFor } from '../edit/names.ts'
import { TeamNotes } from '../edit/team-notes.tsx'
import { useAfterPress } from '../fill/after-press.ts'
import { QuestionField } from '../fill/question.tsx'
import { MoreHelp } from '../fill/more-help.tsx'
import { LongText } from '../fill/rich-text.tsx'
import { useToday } from '../fill/use-today.ts'
import { offeredIn, toValue, toValues, type Written, writtenFrom } from '../fill/written.ts'
import { messages } from '../messages.ts'
import { AnswerList } from '../pages/answer-list.tsx'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { longDate } from '../when.ts'
import { BlocksToFill } from './blocks-to-fill.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { useLeaving } from './leaving.ts'

const text = messages.unit

/** What somebody has written and not kept yet, by question. `from` is what was kept when they began. */
type Mine = Record<string, { value: unknown; from: unknown }>
type Notice = 'saved' | 'discarded' | 'wrong' | 'changed' | 'failed'

const statusId = 'unit-status'

/** As it would be kept. What is wrong, as it has been written. */
const readOf = (question: Question, value: unknown) => {
  const given = toValue(question, value)
  const { answer, problem } = checkAnswer(question, given)
  return problem && problem.code !== 'missing' ? given : answer
}

/** What the unit has to fill in of a submission, with what is being written now. */
function read(submission: ManagedSubmission, team: Team, today: string, mine: Mine) {
  const form = onDay((team.form ?? submission.form) as Form, today)
  const sent = { form: submission.form as Form, answers: submission.answers }
  const saved = team.answers as Answers
  const savedPage = teamWith(form, sent, saved)
  const kept = writtenFrom(savedPage ? questionsOf([savedPage]) : [], saved)
  const written: Written = {
    ...kept,
    ...Object.fromEntries(Object.entries(mine).map(([id, { value }]) => [id, value])),
  }
  const values = toValues({ ...form, pages: [form.team!] }, written)
  const page = teamWith(form, sent, values)
  const questions = page ? questionsOf([page]) : []
  const { answers, problems } = page ? checkPage(page, values) : { answers: {}, problems: [] }
  const changed = questions
    .filter(
      (question) =>
        question.id in mine &&
        !isSame(readOf(question, mine[question.id]!.value), readOf(question, kept[question.id])),
    )
    .map(({ id }) => id)
  // It can be half done, and what was already there can stay as it is: the server says the same.
  const wrong = problems.filter(
    ({ code, question: id }) =>
      code !== 'missing' && id !== undefined && !(saved[id] !== undefined && isSame(saved[id], values[id])),
  )
  return { form, title: form.team!, page, questions, written, values, answers, saved, changed, wrong }
}

/**
 * To read it again, until it is seen. The router ends a little before: what is pressed then would still be done with what there
 * was.
 */
function useReadAgain(submission: ManagedSubmission) {
  const { revalidate } = useRevalidator()
  const waiting = useRef<{ before: ManagedSubmission; goOn: () => void }>(undefined)
  useLayoutEffect(() => {
    if (waiting.current?.before !== submission) waiting.current?.goOn()
  }, [submission])
  return async () => {
    const isSeen = new Promise<void>((goOn) => (waiting.current = { before: submission, goOn }))
    await revalidate()
    await isSeen
  }
}

/** To fill it in. What is written is not kept until somebody says so: who has sent it can read some of it. */
export function useUnit(submission: ManagedSubmission) {
  const { slug } = useManagedForm()
  const { number, team } = submission
  const readAgain = useReadAgain(submission)
  const today = useToday(useInstallation().timeZone)
  const [mine, setMine] = useState<Mine>({})
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const [isTried, setIsTried] = useState(false)
  const [notice, setNotice] = useState<Notice>()
  /** What is being kept now, and how it ends. */
  const saving = useRef<Promise<boolean>>(undefined)
  const afterPress = useAfterPress()
  const now = team?.isAsked ? read(submission, team, today, mine) : undefined
  const isDirty = now !== undefined && now.changed.length > 0
  /** Also what is proposed, and nobody has touched. */
  const canSave = now !== undefined && !isSame(now.answers, now.saved)

  const tellAndFocus = (next: Notice) => {
    flushSync(() => setNotice(next))
    document.getElementById(statusId)?.focus()
    return false
  }
  const keep = async (place: string): Promise<boolean> => {
    if (!now || !team) return false
    if (now.wrong.length > 0) {
      flushSync(() => {
        setIsTried(true)
        setNotice('wrong')
      })
      focusOnWrong(place)
      return false
    }
    try {
      const isDone = await fillIn(slug, number, { answers: now.values, revision: team.revision })
      await readAgain()
      if (!isDone) return tellAndFocus('changed')
      // What has been written since then is still to be kept.
      setMine((after) =>
        Object.fromEntries(
          Object.entries(after)
            .filter(([id, { value }]) => value !== mine[id]?.value)
            .map(([id, { value }]) => [id, { value, from: now.answers[id] }]),
        ),
      )
      setIsTried(false)
      setNotice('saved')
      return true
    } catch {
      return tellAndFocus('failed')
    }
  }
  /**
   * It returns whether it has been done. If not, it says why, and goes to what is wrong in `place`. Somebody can press «Accept»
   * while it is still being kept: then it is the same one that ends.
   */
  const save = (place = '.for-unit'): Promise<boolean> => {
    saving.current ??= keep(place).finally(() => {
      saving.current = undefined
    })
    return saving.current
  }
  return {
    team,
    now,
    notice,
    isDirty,
    canSave,
    save,
    /** What has to be filled in to put it in a state, with what has been answered. */
    neededFor: (state: string) => now?.questions.filter((question) => isNeededFor(question, state)) ?? [],
    isBlank: ({ id }: Question) =>
      now?.answers[id] === undefined && !now?.wrong.some(({ question }) => question === id),
    /** What has not been kept, if it is said. */
    failed: notice && isBad(notice) ? text.notices[notice] : undefined,
    isTold: (question: Question) => Boolean(question.told) && readerOf(submission) !== 'nobody',
    problemOf(question: Question) {
      const problem = now?.wrong.find((each) => each.question === question.id)
      return isTried || isCalculated(question) || left.has(question.id) ? problem : undefined
    },
    /** What somebody else has put where this person is writing. */
    clashOf({ id }: Question) {
      if (!now?.changed.includes(id) || isSame(mine[id]!.from, now.saved[id])) return undefined
      return { theirs: now.saved[id] }
    },
    write({ id }: Question, value: unknown) {
      setMine((before) => ({
        ...before,
        [id]: { value, from: id in before ? before[id]!.from : now?.saved[id] },
      }))
      setNotice(undefined)
    },
    leave: ({ id }: Question) => afterPress(() => setLeft((before) => new Set(before).add(id))),
    takeTheirs({ id }: Question) {
      setMine(({ [id]: _mine, ...others }) => others)
    },
    discard() {
      flushSync(() => {
        setMine({})
        setLeft(new Set())
        setIsTried(false)
        setNotice('discarded')
      })
      document.getElementById(statusId)?.focus()
    },
  }
}
export type Filling = ReturnType<typeof useUnit>

export const focusOnWrong = (place: string) =>
  document
    .querySelector<HTMLElement>(`${place} .question--error :is(input, select, textarea, button)`)
    ?.focus()

/** How who has sent it reads what is for them. */
const readerOf = ({ request, marks, person }: ManagedSubmission) =>
  request?.reader ?? marks?.reader ?? (person ? 'account' : 'nobody')

/** Under the answers, in a form that is not a request. */
export const Unit = ({ submission }: { submission: ManagedSubmission }) => (
  <UnitPart filling={useUnit(submission)} />
)

/** What the unit writes down of a submission: its fields, and what has been done with them. */
export function UnitPart({ filling }: { filling: Filling }) {
  const { team, now, notice, isDirty, canSave, save, discard, isTold } = filling
  if (!team) return null
  const { others, changes } = team
  const page = now?.page
  const name = now ? nameOf({ kind: 'team', part: now.title }) : messages.edit.untitled.team
  const hasTold = now?.questions.some(isTold) ?? false
  return (
    <section className="for-unit" aria-labelledby="unit">
      <div className="for-unit__head">
        <h3 id="unit">{name}</h3>
        <p className="only-team">
          <Icon name="hide" />
          {text.note(hasTold)}
        </p>
      </div>
      {page?.description && (
        <LongText className="page__description" text={page.description} marks={page.format?.description} />
      )}
      {page && (
        <MoreHelp part={page.id} name={page.title} text={page.moreHelp} marks={page.format?.moreHelp} />
      )}
      {now && !page && <p className="for-unit__nothing">{text.nothing}</p>}
      {now && page && (
        <>
          <div className="for-unit__fields">
            <BlocksToFill page={page}>
              {(question) => <UnitField key={question.id} question={question} filling={filling} />}
            </BlocksToFill>
          </div>
          <div className="only-printed block">
            <AnswerList page={page} answers={now.saved} />
          </div>
          <div className="for-unit__do">
            <p id={statusId} role="status" tabIndex={-1} className={isBad(notice) ? 'for-unit__bad' : ''}>
              {notice === 'saved' && !isDirty && <Icon name="check" />}
              {isBad(notice) && <Icon name="alert" />}
              {isBad(notice) || !isDirty ? notice && text.notices[notice] : text.unsaved(now.changed.length)}
            </p>
            {isDirty && (
              <button type="button" className="button" onClick={discard}>
                {text.discard}
              </button>
            )}
            <button
              type="button"
              className={isDirty ? 'button button--primary' : 'button'}
              aria-disabled={!canSave || undefined}
              onClick={() => void (canSave && save())}
            >
              {text.save}
            </button>
          </div>
        </>
      )}
      {others.length > 0 && <Others others={others} />}
      {changes.length > 0 && <Changes changes={changes} />}
      <Leaving filling={filling} name={name} />
    </section>
  )
}

const isBad = (notice: Notice | undefined) => ['wrong', 'changed', 'failed'].includes(notice ?? '')

interface FieldProps {
  question: Question
  filling: Filling
  /** It is being asked to put it in a state, and not only to write it down. */
  isNeeded?: boolean
  /** It is time to say that it is missing. */
  isChecked?: boolean
}

export function UnitField({ question, filling, isNeeded = false, isChecked = false }: FieldProps) {
  const { now, write, leave, problemOf, clashOf, takeTheirs, isTold, isBlank } = filling
  const clash = clashOf(question)
  // It is already in the page: there, it is another field.
  const asked: Question = isNeeded ? { ...question, id: `into-${question.id}`, required: true } : question
  return (
    <QuestionField
      question={asked}
      value={offeredIn(question, now!.written[question.id])}
      problem={isChecked && isBlank(question) ? checkAnswer(asked, undefined).problem : problemOf(question)}
      onChange={(value) => write(question, value)}
      onLeave={() => leave(question)}
      note={
        <>
          {clash && (
            <div className="for-unit__clash" role="alert">
              <p>
                {text.clash(
                  clash.theirs === undefined ? undefined : answerLines(question, clash.theirs).join(', '),
                )}
              </p>
              <button type="button" className="link-button" onClick={() => takeTheirs(question)}>
                {text.takeTheirs}
              </button>
            </div>
          )}
          <TeamNotes
            question={question}
            states={isNeeded ? [] : statesFor(now!.form, question)}
            isTold={isTold(question)}
            who="sent"
          />
        </>
      }
    />
  )
}

/** What was written down in questions that are no longer in the form. */
const Others = ({ others }: Pick<Team, 'others'>) => (
  <section className="block" aria-labelledby="unit-others">
    <h4 className="block__title" id="unit-others">
      {text.others}
    </h4>
    <dl>
      {others.map(({ label, lines }) => (
        <div key={[label, ...lines].join(' ')} className="answer">
          <dt>{label}</dt>
          {lines.map((line) => (
            <dd key={line}>{line}</dd>
          ))}
        </div>
      ))}
    </dl>
  </section>
)

/** Who has written down what, from the last one. */
const Changes = ({ changes }: Pick<Team, 'changes'>) => (
  <details className="for-unit__changes">
    <summary>{text.changes(changes.length)}</summary>
    <ol>
      {changes.toReversed().map(({ at, by, changed }) => (
        <li key={at}>
          <p className="notes__who">
            <strong>{by ? (by.isYou ? text.you : by.name) : text.somebody}</strong>
            <time dateTime={at}>{longDate(new Date(at))}</time>
          </p>
          <dl>
            {changed.map(({ label, before, after }) => (
              <div key={[label, before, after].join(' ')}>
                <dt>{label}</dt>
                <dd>
                  {before && <span className="for-unit__before">{before.join(', ')}</span>}
                  {before && <span className="visually-hidden"> {text.nowIs} </span>}
                  {after ? after.join(', ') : <span className="for-unit__blank">{text.blank}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ol>
  </details>
)

/** Somebody goes to another page with something that is not kept. */
function Leaving({ filling, name }: { filling: Filling; name: string }) {
  const { isDirty, save } = filling
  const blocker = useLeaving(isDirty)
  if (blocker.state !== 'blocked') return null
  return (
    <Confirm
      title={text.leaving.title}
      detail={text.leaving.detail(name)}
      action={text.leaving.save}
      onConfirm={async () => {
        if (await save()) blocker.proceed()
        else blocker.reset()
      }}
      onClose={() => blocker.reset()}
    >
      <button type="button" className="link-button" onClick={() => blocker.proceed()}>
        {text.leaving.discard}
      </button>
    </Confirm>
  )
}
