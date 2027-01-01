import {
  type Check,
  checksOf,
  conditionWith,
  type Form,
  isAnyEnough,
  isOrdered,
  mostChecks,
  outcomesOf,
  type Part,
  type Question,
  scaleOf,
} from '@kaduforms/core'
import { Fragment } from 'react'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { conditionOf, sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import {
  CheckProperty,
  DateProperty,
  EitherProperty,
  NumberProperty,
  OptionText,
  Pair,
  SelectProperty,
  TimeProperty,
} from './fields.tsx'
import { ids } from './ids.ts'
import { nameOf, nameOfPage } from './names.ts'
import { useFocus } from './use-focus.ts'

const text = messages.edit.branches
const { question: ofQuestion } = messages.edit.properties

/** On the page: with what it appears, or what is wrong. Nothing, if it is always there. */
export function When({ part }: { part: Part }) {
  const { state, problems } = useEditor()
  const problem = problems.get(part.id)
  if (problem)
    return (
      <p className="when when--wrong">
        <Icon name="alert" />
        <span>{problem.what}</span>
      </p>
    )
  if (!part.showIf) return null
  const condition = conditionOf(state.form, part.showIf)
  return (
    <p className="when">
      <Icon name="when" />
      <span>
        {condition ? (
          <>
            {text.onlyIf}{' '}
            {condition.checks.map(({ question, verb, what }, index) => (
              // oxlint-disable-next-line react/no-array-index-key -- None of them keeps anything.
              <Fragment key={index}>
                {index > 0 && condition.joint}
                <b>{question}</b> {verb}
                {what && (
                  <>
                    {' '}
                    <b>{what}</b>
                  </>
                )}
              </Fragment>
            ))}
          </>
        ) : (
          text.halfDone
        )}
      </span>
    </p>
  )
}

/** What can be asked of the answer to a question. */
type Way = 'answers' | 'limits' | 'answered' | 'blank'

function waysOf(question: Question): Way[] {
  if (question.type === 'consent') return ['answered', 'blank']
  const own: Way[] = outcomesOf(question).length > 0 ? ['answers'] : isOrdered(question) ? ['limits'] : []
  return [...own, 'answered', 'blank']
}
const wayOf = ({ answered }: Check, question: Question): Way =>
  answered === undefined ? waysOf(question)[0]! : answered ? 'answered' : 'blank'
/** Without what has still to be said. */
function checkOf(question: Question, way: Way = waysOf(question)[0]!): Check {
  if (way === 'answers') return { question: question.id, answers: [] }
  return way === 'limits'
    ? { question: question.id }
    : { question: question.id, answered: way === 'answered' }
}

type Sources = ReturnType<typeof sourcesFor>

/** In the properties: whether it only appears with some answers, and which ones. */
export function ConditionProperty({ part }: { part: Part }) {
  const { state, problems, write } = useEditor()
  const focusOn = useFocus()
  const { form } = state
  const { id, showIf } = part
  const sources = sourcesFor(form, id).filter(({ questions }) => questions.length > 0)
  const questions = sources.flatMap((each) => each.questions)
  const problem = problems.get(id)
  const checks = checksOf(showIf)
  const isOneEnough = isAnyEnough(showIf)
  const ask = (next: Check[], isAny = isOneEnough, field?: string) =>
    write(id, { showIf: conditionWith(next, isAny) }, field)
  // Usually it depends on the one that has just been written, if it has answers to choose from.
  const usual = questions.findLast((question) => outcomesOf(question).length > 0) ?? questions.at(-1)
  return (
    <div className="props__own">
      <CheckProperty
        label={text.condition}
        whyNot={!usual && !showIf ? text.noSources : undefined}
        isChecked={showIf !== undefined}
        onChange={(isChecked) => (isChecked ? ask([checkOf(usual!)]) : write(id, { showIf: undefined }))}
      />
      {showIf && (
        <div className="prop__more">
          {checks.length > 1 && (
            <EitherProperty
              id="condition-joint"
              label={text.joint}
              names={[text.all, text.any]}
              value={isOneEnough}
              onChange={(isAny) => ask(checks, isAny)}
            />
          )}
          {checks.map((check, index) => (
            <CheckFields
              // oxlint-disable-next-line react/no-array-index-key -- The same question can be twice.
              key={`${index} ${check.question}`}
              form={form}
              check={check}
              index={index}
              isOnly={checks.length === 1}
              sources={sources}
              problem={problem?.check === index ? problem.what : undefined}
              onChange={(next, field) =>
                ask(checks.with(index, next), isOneEnough, field && `condition-${index} ${field}`)
              }
              onRemove={() => {
                ask(checks.toSpliced(index, 1))
                focusOn(ids.condition(Math.max(index - 1, 0)))
              }}
            />
          ))}
          {usual && checks.length < mostChecks && (
            <button
              type="button"
              id={ids.addCondition}
              className="choices__add"
              onClick={() => {
                ask([...checks, checkOf(usual)])
                focusOn(ids.condition(checks.length))
              }}
            >
              <Icon name="plus" />
              {text.addCheck}
            </button>
          )}
          <p className="prop__help">{text.conditionHelp}</p>
        </div>
      )}
    </div>
  )
}

interface CheckFieldsProps {
  form: Form
  check: Check
  index: number
  isOnly: boolean
  sources: Sources
  problem: string | undefined
  /** In a field where somebody writes, that is `field`. */
  onChange: (check: Check, field?: string) => void
  onRemove: () => void
}

/** What is asked of one question. */
function CheckFields({ form, check, index, isOnly, sources, problem, onChange, onRemove }: CheckFieldsProps) {
  const questions = sources.flatMap((each) => each.questions)
  const source = questions.find((question) => question.id === check.question)
  const way = source && wayOf(check, source)
  const id = ids.condition(index)
  const name = text.checkNumber(index + 1)
  return (
    <div className="check" {...(!isOnly && { role: 'group', 'aria-label': name })}>
      {!isOnly && (
        <div className="check__head">
          <span aria-hidden="true">{name}</span>
          <IconButton
            icon="remove"
            label={text.removeCheck}
            longLabel={`${text.removeCheck} ${index + 1}`}
            onPress={onRemove}
          />
        </div>
      )}
      <SelectProperty
        id={id}
        label={text.source}
        problem={source ? problem : text.sourceGone}
        value={source?.id ?? ''}
        onChange={(chosen) => onChange(checkOf(questions.find((question) => question.id === chosen)!))}
      >
        {!source && <option value="">{text.chooseSource}</option>}
        {sources.map(({ page, questions: here }) => (
          <optgroup
            key={page.id}
            label={messages.edit.properties.pageNumber(form.pages.indexOf(page) + 1, nameOfPage(page))}
          >
            {here.map((question) => (
              <option key={question.id} value={question.id}>
                {nameOf({ kind: 'question', part: question })}
              </option>
            ))}
          </optgroup>
        ))}
      </SelectProperty>
      {source && (
        <SelectProperty
          id={`${id}-way`}
          label={text.way}
          value={way!}
          onChange={(chosen) => onChange(checkOf(source, chosen as Way))}
        >
          {waysOf(source).map((each) => (
            <option key={each} value={each}>
              {{ ...text.ways, ...(source.type === 'consent' && text.waysOfConsent) }[each]}
            </option>
          ))}
        </SelectProperty>
      )}
      {source && way === 'answers' && <Answers source={source} check={check} onChange={onChange} />}
      {source && way === 'limits' && <Limits source={source} check={check} id={id} onChange={onChange} />}
    </div>
  )
}

type OwnProps = Pick<CheckFieldsProps, 'check' | 'onChange'> & { source: Question }

function Answers({ source, check: { answers = [] }, onChange }: OwnProps) {
  const outcomes = outcomesOf(source)
  // In their order, and without the ones that there were before.
  const choose = (answer: string, isChosen: boolean) =>
    outcomes.map(({ id }) => id).filter((id) => (id === answer ? isChosen : answers.includes(id)))
  return (
    <fieldset className="prop">
      <legend className="visually-hidden">{text.answers}</legend>
      <div className={`options${scaleOf(source) ? ' options--levels' : ''}`}>
        {outcomes.map(({ id, label }) => (
          <label key={id} className="option">
            <input
              className="option__mark"
              type="checkbox"
              checked={answers.includes(id)}
              onChange={({ target }) =>
                onChange({ question: source.id, answers: choose(id, target.checked) })
              }
            />
            <OptionText name={label.trim() || messages.edit.untitled.option} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** One of them is enough. */
function Limits({ source, check: { min, max }, id, onChange }: OwnProps & { id: string }) {
  const write = (name: 'min' | 'max', value: number | string | undefined) => {
    const limits = { min, max, [name]: value }
    onChange(
      {
        question: source.id,
        ...(limits.min !== undefined && { min: limits.min }),
        ...(limits.max !== undefined && { max: limits.max }),
      },
      name,
    )
  }
  const fields = (['min', 'max'] as const).map((name) => {
    const value = name === 'min' ? min : max
    const common = { id: `${id}-${name}`, onChange: (next: number | string | undefined) => write(name, next) }
    if (source.type === 'date' || source.type === 'time') {
      const Field = source.type === 'date' ? DateProperty : TimeProperty
      const label = name === 'min' ? ofQuestion.from : ofQuestion.to
      return (
        <Field key={name} {...common} label={label} value={value === undefined ? undefined : `${value}`} />
      )
    }
    const number = typeof value === 'number' ? value : undefined
    return <NumberProperty key={name} {...common} label={ofQuestion[name]} value={number} hasDecimals />
  })
  return <Pair help={text.oneLimit}>{fields}</Pair>
}
