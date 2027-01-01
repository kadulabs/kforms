import {
  type Block,
  canScore,
  type Form,
  formatNumber,
  mostPoints,
  type Page,
  pointsOf,
  type Question,
  questionsOf,
  scoredIn,
  totalOf,
} from '@kaduforms/core'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { isToPractise } from '../manage/practice.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { CheckProperty, described, useNumber } from './fields.tsx'
import { ids } from './ids.ts'
import { fieldOfKey, missingIn } from './key.ts'
import { nameOf, untitled } from './names.ts'

const text = messages.edit.quiz

/** On the right: whether the form is a questionnaire, and what each of its questions is worth. */
export function QuizProperties() {
  const { state, writeForm } = useEditor()
  const { quiz = false, request } = state.form
  return (
    <>
      <CheckProperty
        id={ids.firstProperty}
        label={text.isQuiz}
        help={text.isQuizHelp}
        // If it is already both things, this is the way out.
        whyNot={request && !quiz ? text.isRequest : undefined}
        isChecked={quiz}
        onChange={(isQuiz) => writeForm({ quiz: isQuiz || undefined })}
      />
      {quiz ? (
        <>
          <div className="props__own">
            <Points form={state.form} />
          </div>
          <div className="props__own">
            <AtTheEnd />
          </div>
        </>
      ) : (
        <p className="prop__help">{text.whatFor}</p>
      )}
    </>
  )
}

/** What who answers sees then, that is not in the form. */
function AtTheEnd() {
  const form = useManagedForm()
  const { slug, told, isToldLater } = form
  return (
    <div className="prop">
      <h3 className="question__label">{text.atTheEnd}</h3>
      <p>
        {text.told(told, isToldLater)}
        {isToPractise(form) && ` ${text.practice}`}
      </p>
      <Link className="link-button points__link" to={`/manage/${slug}/settings#quiz`}>
        {text.changeTold}
      </Link>
    </div>
  )
}

/** The points of all of them, one under the other, to write them without going one by one. */
function Points({ form }: { form: Form }) {
  const { giveAPoint } = useEditor()
  const total = totalOf(scoredIn(form))
  // It stays when it is no longer needed: under it are the fields where somebody is writing.
  const [isOffered, setIsOffered] = useState(false)
  if (total === 0 && !isOffered) setIsOffered(true)
  if (!questionsOf(form.pages).some(canScore)) return <p className="prop__help">{text.nothing}</p>
  return (
    <div className="points" role="group" aria-labelledby={ids.points} aria-describedby="points-help">
      <div className="points__head">
        <h3 className="question__label" id={ids.points}>
          {text.points}
        </h3>
        <p role="status">
          <strong>{formatNumber(total)}</strong> {text.inTotal}
        </p>
      </div>
      {isOffered && (
        <button type="button" className="button points__all" onClick={giveAPoint}>
          {text.toEach}
        </button>
      )}
      {form.pages.flatMap((page) =>
        page.blocks
          .filter(({ questions }) => questions.some(canScore))
          .map((block) => <PointsOfBlock key={block.id} block={block} page={page} />),
      )}
      <p className="prop__help" id="points-help">
        {text.pointsHelp}
      </p>
    </div>
  )
}

function PointsOfBlock({ block, page }: { block: Block; page: Page }) {
  const id = useId()
  const title = block.title?.trim() || nameOf({ kind: 'page', part: page })
  return (
    <div className="points__block" role="group" aria-labelledby={id}>
      <h4 className={`points__title ${untitled(block.title?.trim() || page.title)}`} id={id}>
        {title}
      </h4>
      <ul>
        {block.questions.filter(canScore).map((question) => (
          <PointsOfQuestion key={question.id} question={question} />
        ))}
      </ul>
    </div>
  )
}

function PointsOfQuestion({ question }: { question: Question }) {
  const { goTo } = useEditor()
  const { input, problem } = useWorth(question)
  const id = ids.pointsOf(question.id)
  const missing = pointsOf(question) > 0 && missingIn(question)
  return (
    <li className="points__row">
      <label className={untitled(question.label)} htmlFor={id}>
        {nameOf({ kind: 'question', part: question })}
      </label>
      <input {...described({ id, problem })} {...input} />
      {problem && (
        <p className="question__error" id={`${id}-problem`}>
          <Icon name="alert" />
          <span>
            <span className="visually-hidden">{messages.fill.error}</span> {problem}
          </span>
        </p>
      )}
      {missing && (
        <button
          type="button"
          className="link-button points__todo"
          onClick={() => goTo({ part: question.id, field: fieldOfKey(question) })}
        >
          <Icon name="alert" />
          {missing}
        </button>
      )}
    </li>
  )
}

/** The field of the points of a question, in the list or in its own properties. */
export function useWorth(question: Question) {
  const { write } = useEditor()
  return useNumber({
    value: 'points' in question ? question.points : undefined,
    min: 0,
    max: mostPoints,
    hasDecimals: true,
    mostDecimals: 2,
    onChange: (points) => write(question.id, { points }, 'points'),
  })
}
