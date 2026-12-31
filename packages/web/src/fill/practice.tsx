import type { CheckedAnswer } from '@kaduforms/api'
import {
  checkAnswer,
  type OfferedScore,
  pointsOf,
  type Question,
  questionsOf,
  wordsOf,
} from '@kaduforms/core'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { RightAnswer, Said, VerdictName, WhyRight } from '../pages/marked-answer.tsx'
import { Icon } from '../pages/parts.tsx'
import { useTranslated, useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import type { Check } from './filling.ts'

/** What is said of an answer. With `changed`, what was said was of another one. */
type Outcome =
  | { is: 'checking' | 'blank' | 'changed' | 'failed' }
  | { is: 'checked'; found: CheckedAnswer; hasRight: boolean }

export interface Practice {
  /** Whether something is said under a question. */
  has: (question: Question) => boolean
  isByPerson: (question: Question) => boolean
  outcomeOf: (id: string) => Outcome | undefined
  check: (id: string, answer: unknown) => Promise<void>
  missing: (id: string) => void
  seeRight: (id: string) => void
  changed: (id: string) => void
  forget: () => void
}

/** What has been checked, in all the pages. It is not kept: only what is sent at the end counts. */
export function usePractice(offered: OfferedScore['practice'], ask: Check | undefined): Practice | undefined {
  const [outcomes, setOutcomes] = useState<ReadonlyMap<string, Outcome>>(new Map())
  if (!offered || !ask) return undefined
  const change = (id: string, next: (before: Outcome | undefined) => Outcome | undefined) =>
    setOutcomes((all) => {
      const outcome = next(all.get(id))
      if (outcome === all.get(id)) return all
      const rest = [...all].filter(([other]) => other !== id)
      return new Map(outcome ? [...rest, [id, outcome]] : rest)
    })
  return {
    has: (question) => pointsOf(question) > 0,
    isByPerson: ({ id }) => offered.byPerson.includes(id),
    outcomeOf: (id) => outcomes.get(id),
    check: async (id, answer) => {
      const checking: Outcome = { is: 'checking' }
      change(id, () => checking)
      const found = await ask(id, answer).catch(() => undefined)
      const outcome: Outcome = found ? { is: 'checked', found, hasRight: false } : { is: 'failed' }
      // In the meantime it can have been changed.
      change(id, (before) => (before === checking ? outcome : before))
    },
    missing: (id) => change(id, () => ({ is: 'blank' })),
    seeRight: (id) =>
      change(id, (before) => (before?.is === 'checked' ? { ...before, hasRight: true } : before)),
    changed: (id) =>
      change(id, (before) =>
        before?.is === 'checked' ? { is: 'changed' } : before?.is === 'changed' ? before : undefined,
      ),
    forget: () => setOutcomes(new Map()),
  }
}

interface Props {
  question: Question
  practice: Practice
  /** What there is in its field, as it would be sent. */
  value: unknown
  /** It is not an answer that can be sent, and it is said in its place. */
  onWrong: () => void
}

/** Under a question, what says whether its answer is right. */
export function Attempt({ question, practice, value, onWrong }: Props) {
  const { practice: text } = useWords()
  const { id, label } = question
  if (practice.isByPerson(question))
    return (
      <p className="answer-key">
        <Icon name="person" />
        <span>{text.byPerson}</span>
      </p>
    )
  const outcome = practice.outcomeOf(id)
  const isStill = outcome?.is === 'checked' || outcome?.is === 'checking'
  const check = () => {
    if (isStill) return
    const { answer, problem } = checkAnswer(question, value)
    if (problem && problem.code !== 'missing' && problem.code !== 'missing-rows') onWrong()
    else if (problem || answer === undefined) practice.missing(id)
    else void practice.check(id, value)
  }
  return (
    <div className="attempt">
      {/* It keeps the focus: with `disabled` it would lose it. */}
      <button
        type="button"
        className="button attempt__check"
        aria-disabled={isStill ? true : undefined}
        onClick={check}
      >
        {outcome?.is === 'changed' ? text.again : text.check}
        <span className="visually-hidden"> {label}</span>
      </button>
      {/* It is there from the beginning, because a reader only says what changes inside. */}
      <div className="attempt__said" role="status">
        {outcome?.is === 'checked' ? (
          <Told {...outcome} onSeeRight={() => practice.seeRight(id)} />
        ) : (
          outcome && outcome.is !== 'checking' && <p className="attempt__note">{text[outcome.is]}</p>
        )}
      </div>
    </div>
  )
}

interface ToldProps {
  found: CheckedAnswer
  hasRight: boolean
  onSeeRight: () => void
}

/** If it is right, why. If not, what is said of what was chosen: the right one is only for who asks for it. */
function Told({ found: { mark, form }, hasRight, onSeeRight }: ToldProps) {
  const words = useWords()
  const { practice: text } = words
  const [question] = questionsOf(useTranslated(form).pages)
  if (!question) return null
  const { verdict } = mark
  const isRight = verdict === 'right'
  const detail = isRight ? undefined : whatIsRight(question, mark.parts, words)
  const place = `right-${question.id}`
  // The button is no longer there.
  const see = () => {
    flushSync(onSeeRight)
    document.getElementById(place)?.focus()
  }
  return (
    <div className={`told told--${verdict}`}>
      <p className="told__title">
        <VerdictName verdict={verdict} />
        {detail && <span>{detail}</span>}
      </p>
      <Said question={question} />
      {isRight || hasRight ? (
        <div className="told__right" id={place} tabIndex={-1}>
          {!isRight && <RightAnswer question={question} hasAnswer={false} />}
          <WhyRight question={question} />
        </div>
      ) : (
        <p className="told__more">
          {text.canChange}{' '}
          <button type="button" className="link-button" onClick={see}>
            {text.seeRight}
          </button>
        </p>
      )}
    </div>
  )
}

/** The most rows that are named, if they are not right. */
const mostRows = 3

/** How much of it is right, if it has several parts and some are. */
function whatIsRight(
  question: Question,
  parts: Record<string, boolean> = {},
  { practice: text, language, quoted }: Words,
): string | undefined {
  const all = Object.entries(parts)
  const wrong = all.filter(([, isRight]) => !isRight).map(([id]) => id)
  const hits = all.length - wrong.length
  if (hits === 0) return undefined
  if (question.type === 'choices')
    return text.chosen(hits, question.answerKey?.right?.length ?? 0, wrong.length)
  if (question.type === 'ranking') return text.places(hits, all.length)
  if (question.type !== 'matrix') return undefined
  const rows = question.rows.filter(({ id }) => wrong.includes(id)).map(({ label }) => quoted(label))
  const said = text.rows(hits, question.rows.length)
  return rows.length > mostRows ? said : `${said} ${text.lookAgain(wordsOf(language).and(rows))}`
}
