import type { Draft } from '@kaduforms/api'
import {
  canBeRight,
  formatNumber,
  keyChangesOf,
  type Option,
  outcomesOf,
  pointsOf,
  type Question,
  type QuestionTypeName,
  rightRange,
  rightText,
  scoredIn,
  totalOf,
} from '@kaduforms/core'
import { type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { useLoaderData } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { changedKey } from './changed-key.ts'
import { Clash, PropertyTop, useWriter } from './company.tsx'
import { useCompanyOfEditor } from './company-context.ts'
import { useEditor } from './context.ts'
import {
  CheckProperty,
  DateProperty,
  decimalsOf,
  described,
  Missing,
  NumberProperty,
  Pair,
  PickProperty,
  Property,
  TextProperty,
} from './fields.tsx'
import { ids } from './ids.ts'
import { missingIn } from './key.ts'
import { nameOf } from './names.ts'
import type { Right } from './options.tsx'
import { useWorth } from './quiz-properties.tsx'
import { RichProperty, withMarks } from './rich-property.tsx'
import { fieldOf } from './text-places.ts'

// In the properties of a question of a questionnaire: what it is worth, which answer is right and what is said of it.

const text = messages.edit.quiz

type Of<Type extends QuestionTypeName> = Extract<Question, { type: Type }>

/** That it is not said which one is right, and what happens if it is not. */
const staysIn = (question: Question) => {
  const missing = missingIn(question)
  return missing && text.stays(missing)
}

/** How many points, of how many. */
export function Worth({ question }: { question: Question }) {
  const { form } = useEditor().state
  const { input, problem } = useWorth(question)
  const id = ids.worth
  const { 'aria-describedby': ofProblem, ...field } = described({ id, problem })
  return (
    <Property id={id} label={text.points} problem={problem}>
      <span className="worth">
        <input {...field} {...input} aria-describedby={[ofProblem, 'worth-of'].filter(Boolean).join(' ')} />
        <span id="worth-of">{text.ofTotal(formatNumber(totalOf(scoredIn(form))))}</span>
      </span>
    </Property>
  )
}

/** For a list of options: to say, in each one, whether it is right. */
export function useRightOptions(question: Of<'choice' | 'choices'>) {
  const { writeKey } = useEditor()
  const { id, options, answerKey: { right = [] } = {} } = question
  const mark: Right = {
    isRight: (option) => right.includes(option),
    onChange(option, isRight) {
      const next = options
        .map((each) => each.id)
        .filter((each) => (each === option ? isRight : right.includes(each)))
      writeKey(id, { right: next.length > 0 ? next : undefined })
    },
  }
  return {
    intro: question.type === 'choice' ? text.markRight : text.markAllRight,
    missing: staysIn(question),
    right: mark,
  }
}

/** Under each row, the one that is right. */
export function useRightOfRows(question: Of<'matrix'>) {
  const { writeKey } = useEditor()
  const { id, options, answerKey: { right = {} } = {} } = question
  const write = (row: string, option: string) => {
    const others = Object.entries(right).filter(([each]) => each !== row)
    const next = option ? [...others, [row, option]] : others
    writeKey(id, { right: next.length > 0 ? Object.fromEntries(next) : undefined })
  }
  return {
    intro: text.chooseRight,
    missing: staysIn(question),
    className: 'choice--row',
    renderBeside: (row: Pick<Option, 'id'>, name: string) => (
      <select
        id={ids.rightOption(row.id)}
        className="input choice__more"
        aria-label={text.rightOf(name)}
        value={options.some((option) => option.id === right[row.id]) ? right[row.id] : ''}
        onChange={({ target }) => write(row.id, target.value)}
      >
        <option value="">{text.noneRight}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label.trim() || messages.edit.untitled.option}
          </option>
        ))}
      </select>
    ),
  }
}

/** Whether each part that is right has its points, or all of them are needed. */
export function ShareProperty({ question }: { question: Of<'choices' | 'matrix' | 'ranking'> }) {
  const { writeKey } = useEditor()
  const { id, type, answerKey } = question
  const points = pointsOf(question)
  const parts =
    type === 'choices'
      ? question.options.filter((option) => question.answerKey?.right?.includes(option.id)).length
      : (type === 'matrix' ? question.rows : question.options).length
  const each = points > 0 && parts > 0 ? points / parts : undefined
  const { share } = text
  return (
    <PickProperty
      id="share"
      label={share.title}
      names={{ each: share[type], whole: share.whole }}
      descriptions={{
        each:
          type === 'choices' ? share.choicesHelp(each) : each === undefined ? undefined : share.each(each),
        whole: points > 0 ? share.wholeHelp(points) : undefined,
      }}
      value={answerKey?.whole ? 'whole' : 'each'}
      onChange={(name) => writeKey(id, { whole: name === 'whole' || undefined })}
    />
  )
}

/** Who corrects a text, and with what. */
export function TextKey({ question }: { question: Of<'text'> }) {
  const { writeKey } = useEditor()
  const { id, multiline = false, answerKey: { right, inside = false } = {} } = question
  /** To have them again if somebody only wanted to see the other one. */
  const last = useRef(right ?? [''])
  if (multiline) return <ByHand question={question} why={text.who.longText} />
  return (
    <>
      <PickProperty
        id="who"
        label={text.who.title}
        names={{ itself: text.who.itself, person: text.who.person }}
        descriptions={{ itself: text.who.itselfHelp, person: text.who.personHelp }}
        value={right ? 'itself' : 'person'}
        onChange={(name) => {
          if (right) last.current = right
          writeKey(id, { right: name === 'itself' ? last.current : undefined })
        }}
      />
      {right ? (
        <>
          <WaysToWrite
            forms={right.length > 0 ? right : ['']}
            missing={staysIn(question)}
            onChange={(forms, field) => writeKey(id, { right: forms }, field)}
          />
          <CheckProperty
            label={text.forms.inside}
            help={text.forms.insideHelp(right[0]?.trim() ?? '')}
            isChecked={inside}
            onChange={(isInside) => writeKey(id, { inside: isInside || undefined })}
          />
        </>
      ) : (
        <GuideProperty question={question} />
      )}
    </>
  )
}

interface WaysProps {
  forms: string[]
  missing: string | undefined
  onChange: (forms: string[], field?: string) => void
}

/** Each way in which the answer is right. There is always one, even if it is still blank. */
function WaysToWrite({ forms, missing, onChange }: WaysProps) {
  const focusNext = useRef<number>(undefined)
  useLayoutEffect(() => {
    if (focusNext.current === undefined) return
    document.getElementById(ids.way(focusNext.current))?.focus()
    focusNext.current = undefined
  })
  const add = (index: number) => {
    focusNext.current = index
    onChange(forms.toSpliced(index, 0, ''))
  }
  const remove = (index: number) => {
    focusNext.current = Math.min(index, forms.length - 2)
    onChange(forms.toSpliced(index, 1))
  }
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (forms[index + 1] === '') document.getElementById(ids.way(index + 1))?.focus()
    else if (forms[index]?.trim()) add(index + 1)
  }
  return (
    <fieldset className="choices" aria-describedby="ways-help">
      <legend className="question__label">{text.rightAnswers}</legend>
      <ol>
        {forms.map((form, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- They are only texts, and they can be the same one.
          <li key={index} className="choice choice--form">
            <input
              className="input"
              id={ids.way(index)}
              type="text"
              autoComplete="off"
              maxLength={500}
              aria-label={text.forms.one(index + 1)}
              value={form}
              onChange={({ target }) => onChange(forms.with(index, target.value), `way ${index}`)}
              onKeyDown={(event) => onKeyDown(event, index)}
            />
            {forms.length > 1 && (
              <IconButton
                icon="remove"
                label={text.forms.remove}
                longLabel={text.forms.removeThat(form.trim() || text.forms.one(index + 1))}
                onPress={() => remove(index)}
              />
            )}
          </li>
        ))}
      </ol>
      {missing && <Missing>{missing}</Missing>}
      <button type="button" className="choices__add" onClick={() => add(forms.length)}>
        <Icon name="plus" />
        {text.forms.add}
      </button>
      <p className="prop__help" id="ways-help">
        {text.forms.help}
      </p>
    </fieldset>
  )
}

/** That something else was right when some people answered, and what can be done with what they did. */
export function KeyChanged({ question }: { question: Question }) {
  const { form } = useEditor().state
  const { published } = useLoaderData<Draft>()
  const { submissions } = useManagedForm()
  const change =
    published && submissions > 0
      ? keyChangesOf(published.form, form).find(({ after }) => after.id === question.id)
      : undefined
  return (
    <div className="key-changed" role="status">
      {change && (
        <div className="notice notice--changed">
          <p>
            {rightText(change.before) === undefined
              ? text.changed.wasByPerson(submissions)
              : text.changed.notice(changedKey(change).before, submissions)}
          </p>
        </div>
      )}
    </div>
  )
}

/** What nobody but a person can correct. */
export const ByHand = ({ question, why }: { question: Of<'text' | 'file'>; why: string }) => (
  <>
    <div className="prop">
      <p className="question__label">{text.who.title}</p>
      <p className="answer-key">
        <Icon name="person" />
        <span>{why}</span>
      </p>
    </div>
    <GuideProperty question={question} />
  </>
)

function GuideProperty({ question }: { question: Of<'text' | 'file'> }) {
  const { writeKey } = useEditor()
  return (
    <TextProperty
      id={ids.guide}
      label={text.guide}
      help={text.guideHelp}
      rows={3}
      isLong
      value={question.answerKey?.guide}
      onChange={(guide) => writeKey(question.id, { guide: guide || undefined }, 'guide')}
    />
  )
}

export function NumberKey({ question }: { question: Of<'number'> }) {
  const { writeKey } = useEditor()
  const { id, decimals = 0, answerKey: { right, margin } = {} } = question
  const range = rightRange(question)?.map((each) => formatNumber(each)) as [string, string] | undefined
  const problem = staysIn(question) ?? (canBeRight(question) ? undefined : text.notPossible.number)
  return (
    <Pair
      help={
        problem ? (
          <Missing>{problem}</Missing>
        ) : range && range[0] !== range[1] ? (
          text.range(...range)
        ) : (
          range && text.onlyThat
        )
      }
    >
      <NumberProperty
        id={ids.right}
        label={text.rightAnswer}
        value={right}
        hasDecimals
        onChange={(next) => {
          const needed = next === undefined ? 0 : decimalsOf(next)
          // Who answers could not write it.
          writeKey(id, { right: next }, 'right', needed > decimals ? { decimals: needed } : {})
        }}
      />
      <NumberProperty
        id="margin"
        label={text.margin}
        value={margin}
        min={0}
        hasDecimals
        onChange={(next) => writeKey(id, { margin: next || undefined }, 'margin')}
      />
    </Pair>
  )
}

export function DateKey({ question }: { question: Of<'date'> }) {
  const { writeKey } = useEditor()
  const problem = staysIn(question) ?? (canBeRight(question) ? undefined : text.notPossible.date)
  return (
    <>
      <DateProperty
        id={ids.right}
        label={text.rightAnswer}
        value={question.answerKey?.right}
        onChange={(right) => writeKey(question.id, { right }, 'right')}
      />
      {problem && <Missing>{problem}</Missing>}
    </>
  )
}

export function YesNoKey({ question }: { question: Of<'yes-no'> }) {
  const { writeKey } = useEditor()
  const missing = staysIn(question)
  const [yes, no] = outcomesOf(question)
  return (
    <>
      <PickProperty
        id={ids.right}
        className="options--pair"
        label={text.rightAnswer}
        names={{ [yes!.id]: yes!.label, [no!.id]: no!.label }}
        value={question.answerKey?.right?.[0]}
        onChange={(right) => writeKey(question.id, { right: [right] })}
      />
      {missing && <Missing>{missing}</Missing>}
    </>
  )
}

/** What somebody reads when they see how they have done. */
export function SaidProperty({ question }: { question: Question }): ReactNode {
  const { writeKey } = useEditor()
  const { undecided } = useCompanyOfEditor()
  const [isOpen, setIsOpen] = useState(false)
  const outcomes = outcomesOf(question)
  const key = 'answerKey' in question ? question.answerKey : undefined
  const { explanation, format } = key ?? {}
  const written = (key && 'messages' in key && key.messages) || {}
  const right = key && 'right' in key && Array.isArray(key.right) ? key.right : []
  const { said } = text
  const count = outcomes.filter(({ id }) => written[id]).length
  const hasOptions = outcomes.length > 0
  const hasClash = undecided.some(({ place }) =>
    [ids.explanation, ...outcomes.map(({ id }) => ids.said(id))].includes(
      fieldOf(place).part === question.id ? fieldOf(place).field : '',
    ),
  )
  const say = (outcome: string, message: string) => {
    const next = Object.entries({ ...written, [outcome]: message }).filter(([, each]) => each)
    writeKey(
      question.id,
      { messages: next.length > 0 ? Object.fromEntries(next) : undefined },
      `said ${outcome}`,
    )
  }
  const state = hasOptions
    ? count > 0
      ? said.count(count)
      : explanation
        ? said.onlyExplanation
        : said.none
    : explanation
      ? said.written
      : said.notWritten
  return (
    <div className="props__own">
      <details
        className="fold"
        open={isOpen || hasClash}
        onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}
      >
        <summary>
          <span className="question__label">{hasOptions ? said.title : said.explanation}</span>
          <span className="fold__state">{state}</span>
          <Icon name="menu" />
        </summary>
        <div className="fold__body">
          {hasOptions && <p className="prop__help">{said.help}</p>}
          {outcomes.map(({ id, label }) => (
            <SaidOf
              key={id}
              id={ids.said(id)}
              name={label.trim() || messages.edit.untitled.option}
              isRight={right.includes(id)}
              value={written[id]}
              onChange={(message) => say(id, message)}
            />
          ))}
          <RichProperty
            id={ids.explanation}
            kind="long"
            label={
              hasOptions
                ? said.explanation
                : `${said.explanation}: ${nameOf({ kind: 'question', part: question })}`
            }
            hasHiddenLabel={!hasOptions}
            help={said.explanationHelp}
            rows={2}
            value={explanation}
            marks={format?.explanation}
            onChange={({ text: next, marks }) =>
              writeKey(
                question.id,
                { explanation: next || undefined, format: withMarks(format, 'explanation', marks) },
                'explanation',
              )
            }
          />
        </div>
      </details>
    </div>
  )
}

interface SaidOfProps {
  id: string
  name: string
  isRight: boolean
  value: string | undefined
  onChange: (value: string) => void
}

/** What is said to who chooses one of the options. */
function SaidOf({ id, name, isRight, value = '', onChange }: SaidOfProps) {
  const writer = useWriter(id)
  return (
    <div className={`prop said${writer.className}`}>
      <PropertyTop note={writer.note}>
        <label className="said__option" htmlFor={id}>
          <Icon name={isRight ? 'hit' : 'missed'} />
          <span>
            <span className="visually-hidden">{isRight ? text.said.isRight : text.said.isNotRight}</span>{' '}
            {name}
          </span>
        </label>
      </PropertyTop>
      <textarea
        className="input"
        id={id}
        rows={1}
        maxLength={500}
        value={value}
        onChange={({ target }) => onChange(target.value.replace(/\s*[\r\n]+\s*/g, ' '))}
      />
      <Clash field={id} />
    </div>
  )
}
