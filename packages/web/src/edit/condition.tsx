import {
  calculationOf,
  type Check,
  checksOf,
  type Condition,
  type ConditionName,
  conditionWith,
  type Form,
  isAnyEnough,
  isOrdered,
  mostChecks,
  outcomesOf,
  type Part,
  type Question,
  requiredIfOf,
  scaleOf,
} from '@kaduforms/core'
import { Fragment } from 'react'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { conditionOf, sourceOfOptions, sourcesFor } from './branches.ts'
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
import { usedIn } from './formula-names.ts'
import { ids } from './ids.ts'
import { SourceOptions } from './source-options.tsx'
import { useFocus } from './use-focus.ts'

const text = messages.edit.branches
const { question: ofQuestion } = messages.edit.properties

/** On the page: with what it appears and with what it is required, or what is wrong. Nothing, if it is always the same. */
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
  const requiredIf = 'type' in part ? requiredIfOf(part) : undefined
  const calculation = 'type' in part && calculationOf(part)
  const source = 'type' in part ? sourceOfOptions(state.form, part) : undefined
  const said = [
    { condition: part.showIf, start: text.onlyIf, halfDone: text.halfDone },
    { condition: requiredIf, start: text.required.onlyIf, halfDone: text.required.halfDone },
  ].flatMap(({ condition, ...words }) =>
    condition ? [<Said key={words.start} form={state.form} condition={condition} {...words} />] : [],
  )
  if (source)
    said.push(
      <p key={text.offered.by} className="when">
        <Icon name="when" />
        <span>
          {text.offered.by} <b>{source}</b>
        </span>
      </p>,
    )
  if (calculation)
    said.push(
      <Calculated
        key={messages.edit.calculation.by}
        used={usedIn(state.form, part as Question)}
        isHalfDone={calculation.formula.trim() === ''}
        canChange={calculation.canChange ?? false}
      />,
    )
  return said.length > 1 ? <div className="whens">{said}</div> : said
}

interface CalculatedProps {
  /** The questions that it is calculated with. */
  used: string[]
  isHalfDone: boolean
  canChange: boolean
}

function Calculated({ used, isHalfDone, canChange }: CalculatedProps) {
  const { by, alone, halfDone, orChanged } = messages.edit.calculation
  return (
    <p className="when">
      <Icon name="calculation" />
      <span>
        {isHalfDone ? halfDone : used.length === 0 ? alone : by}
        {used.map((name, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- Two of them can be called the same.
          <Fragment key={index}>
            {index === 0 ? ' ' : index === used.length - 1 ? text.and : ', '}
            <b>{name}</b>
          </Fragment>
        ))}
        {canChange && !isHalfDone && orChanged}
      </span>
    </p>
  )
}

interface SaidProps {
  form: Form
  condition: Condition
  /** What goes before the condition. */
  start: string
  halfDone: string
}

function Said({ form, condition: whole, start, halfDone }: SaidProps) {
  const condition = conditionOf(form, whole)
  return (
    <p className="when">
      <Icon name="when" />
      <span>
        {condition ? (
          <>
            {start}{' '}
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
          halfDone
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

export type Sources = ReturnType<typeof sourcesFor>

/** What is different in each condition: what it is called, and why it cannot be asked for. */
const wordsFor = {
  showIf: { label: text.condition, help: text.conditionHelp },
  requiredIf: { label: text.required.condition, help: text.required.help },
}

/** In the properties: whether it only appears with some answers, or is only required with them, and which ones. */
export function ConditionProperty({ part, name = 'showIf' }: { part: Part; name?: ConditionName }) {
  const { state, problems, write } = useEditor()
  const { form } = state
  const { id } = part
  const condition: Condition | undefined =
    name === 'showIf' ? part.showIf : 'type' in part ? requiredIfOf(part) : undefined
  const isAlways = name === 'requiredIf' && 'type' in part && part.required === true
  const sources = withQuestions(sourcesFor(form, id))
  const problem = problems.get(id)
  const usual = usualCheck(sources)
  // It is enough to be told once.
  if (name === 'requiredIf' && !usual && !condition) return null
  return (
    <div className="props__own">
      <CheckProperty
        label={wordsFor[name].label}
        whyNot={isAlways ? text.required.always : !usual && !condition ? text.noSources : undefined}
        isChecked={condition !== undefined}
        onChange={(isChecked) => write(id, { [name]: isChecked ? usual : undefined })}
      />
      {condition && (
        <div className="prop__more" role="group" aria-label={wordsFor[name].label}>
          <ConditionFields
            condition={condition}
            name={name}
            sources={sources}
            problemIn={(index) =>
              problem?.of === name && problem.check === index ? problem.what : undefined
            }
            onChange={(next, field) => write(id, { [name]: next }, field)}
          />
          <p className="prop__help">{wordsFor[name].help}</p>
        </div>
      )}
    </div>
  )
}

export const withQuestions = (sources: Sources): Sources =>
  sources.filter(({ questions }) => questions.length > 0)

/** Usually it depends on the one that has just been written, if it has answers to choose from. None, if there is none yet. */
export function usualCheck(sources: Sources): Check | undefined {
  const questions = sources.flatMap((each) => each.questions)
  const usual = questions.findLast((question) => outcomesOf(question).length > 0) ?? questions.at(-1)
  return usual && checkOf(usual)
}

interface ConditionFieldsProps {
  condition: Condition
  name: ConditionName
  sources: Sources
  /** What is wrong in one of its checks. */
  problemIn: (index: number) => string | undefined
  /** In a field where somebody writes, that is `field`. */
  onChange: (condition: Condition | undefined, field?: string) => void
}

/** Each thing that has to be true, and whether all of them have to be. */
export function ConditionFields({ condition, name, sources, problemIn, onChange }: ConditionFieldsProps) {
  const focusOn = useFocus()
  const checks = checksOf(condition)
  const isOneEnough = isAnyEnough(condition)
  const ask = (next: Check[], isAny = isOneEnough, field?: string) =>
    onChange(conditionWith(next, isAny), field)
  const usual = usualCheck(sources)
  return (
    <>
      {checks.length > 1 && (
        <EitherProperty
          id={`${ids.condition(0, name)}-joint`}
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
          check={check}
          index={index}
          id={ids.condition(index, name)}
          isOnly={checks.length === 1}
          sources={sources}
          problem={problemIn(index)}
          onChange={(next, field) =>
            ask(checks.with(index, next), isOneEnough, field && `${ids.condition(index, name)} ${field}`)
          }
          onRemove={() => {
            ask(checks.toSpliced(index, 1))
            focusOn(ids.condition(Math.max(index - 1, 0), name))
          }}
        />
      ))}
      {usual && checks.length < mostChecks && (
        <button
          type="button"
          id={ids.addCondition(name)}
          className="choices__add"
          onClick={() => {
            ask([...checks, usual])
            focusOn(ids.condition(checks.length, name))
          }}
        >
          <Icon name="plus" />
          {text.addCheck}
        </button>
      )}
    </>
  )
}

interface CheckFieldsProps {
  check: Check
  index: number
  id: string
  isOnly: boolean
  sources: Sources
  problem: string | undefined
  /** In a field where somebody writes, that is `field`. */
  onChange: (check: Check, field?: string) => void
  onRemove: () => void
}

/** What is asked of one question. */
function CheckFields({ check, index, id, isOnly, sources, problem, onChange, onRemove }: CheckFieldsProps) {
  const questions = sources.flatMap((each) => each.questions)
  const source = questions.find((question) => question.id === check.question)
  const way = source && wayOf(check, source)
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
        <SourceOptions sources={sources} />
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
