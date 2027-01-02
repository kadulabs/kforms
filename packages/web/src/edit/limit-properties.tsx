import {
  fixedOf,
  formatAmount,
  formatDay,
  isFrom,
  isFromToday,
  type LimitFrom,
  limitsFrom,
  mostPlus,
  type PartChanges,
  placeOfLimit,
  type Question,
} from '@kaduforms/core'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import { DateProperty, NumberProperty, Pair, SelectProperty, TimeProperty } from './fields.tsx'
import { SourceOptions } from './source-options.tsx'
import { useFocus } from './use-focus.ts'

const text = messages.edit.limits
const { question: ofQuestion } = messages.edit.properties

type Limited = Extract<Question, { type: 'number' | 'date' | 'time' | 'schedule' }>
/** The limits of a schedule are two days. */
const typeIn = ({ type }: Limited) => (type === 'schedule' ? 'date' : type)
type Name = 'min' | 'max'

/**
 * The first one and the last one that can be answered: always the same, what is answered to a question of before, or for a day,
 * the one when it is answered.
 */
export function LimitsProperty({ question }: { question: Limited }) {
  const { state, write } = useEditor()
  const focusOn = useFocus()
  const { id } = question
  const type = typeIn(question)
  const sources = sourcesFor(state.form, id)
    .map(({ page, questions }) => ({ page, questions: questions.filter((each) => each.type === type) }))
    .filter(({ questions }) => questions.length > 0)
  const nearest = sources.at(-1)?.questions.at(-1)
  const usual: LimitFrom | undefined = nearest
    ? { question: nearest.id }
    : type === 'date'
      ? { today: true }
      : undefined
  const names = (['min', 'max'] as const).filter((name) => !isFrom(question[name]))
  const change = (name: Name, value: number | string | LimitFrom | undefined, field?: string) =>
    write(id, { [name]: value } as PartChanges, field)
  return (
    <>
      {names.length > 0 && (
        <Pair
          help={
            names.length < 2
              ? undefined
              : question.type === 'schedule'
                ? ofQuestion.schedule.periodHelp
                : ofQuestion[`${type}Help`]
          }
        >
          {names.map((name) => (
            <Fixed
              key={name}
              question={question}
              name={name}
              onChange={(value) => change(name, value, name)}
            />
          ))}
        </Pair>
      )}
      {limitsFrom(question).map(({ name, from }) => (
        <OfAnother
          key={name}
          question={question}
          name={name}
          from={from}
          sources={sources}
          onChange={(next, field) => change(name, next, field)}
          onRemove={() => {
            change(name, undefined)
            focusOn(name)
          }}
        />
      ))}
      {usual &&
        names.map((name) => (
          <button
            key={name}
            type="button"
            className="choices__add"
            onClick={() => {
              change(name, usual)
              focusOn(name)
            }}
          >
            <Icon name="plus" />
            {text[type].name[name]}
          </button>
        ))}
    </>
  )
}

interface FixedProps {
  question: Limited
  name: Name
  onChange: (value: number | string | undefined) => void
}

function Fixed({ question, name, onChange }: FixedProps) {
  const common = { id: name, onChange }
  if (question.type === 'number')
    return <NumberProperty {...common} label={ofQuestion[name]} value={fixedOf(question[name])} hasDecimals />
  const Field = question.type === 'time' ? TimeProperty : DateProperty
  const label = name === 'min' ? ofQuestion.from : ofQuestion.to
  return <Field {...common} label={label} value={fixedOf(question[name])} />
}

/** In place of a question. It cannot be the identifier of any. */
const today = '#today'

type Way = 'same' | 'after' | 'before'
const wayOf = ({ plus = 0 }: LimitFrom): Way => (plus === 0 ? 'same' : plus > 0 ? 'after' : 'before')

interface OfAnotherProps {
  question: Limited
  name: Name
  from: LimitFrom
  sources: ReturnType<typeof sourcesFor>
  /** In the field where somebody writes, that is `field`. */
  onChange: (from: LimitFrom, field?: string) => void
  onRemove: () => void
}

function OfAnother({ question, name, from, sources, onChange, onRemove }: OfAnotherProps) {
  const { problems } = useEditor()
  const type = typeIn(question)
  const words = text[type]
  const source = isFromToday(from)
    ? today
    : sources.flatMap(({ questions }) => questions).find((each) => each.id === from.question)?.id
  const problem = problems.get(question.id)
  const way = wayOf(from)
  const write = (next: number, field?: string) => {
    const { plus: _, ...rest } = from
    onChange({ ...rest, ...(next !== 0 && { plus: next }) }, field)
  }
  const choose = (chosen: string) => {
    const margin = from.plus !== undefined && { plus: from.plus }
    onChange(chosen === today ? { today: true, ...margin } : { question: chosen, ...margin })
  }
  return (
    <div className="check" role="group" aria-label={words.name[name]}>
      <div className="check__head">
        <span aria-hidden="true">{words.name[name]}</span>
        <IconButton
          icon="remove"
          label={text.remove}
          longLabel={`${text.remove}: ${words.name[name]}`}
          onPress={onRemove}
        />
      </div>
      <SelectProperty
        id={name}
        label={text.source}
        problem={source ? (problem?.limit === name ? problem.what : undefined) : text.gone}
        value={source ?? ''}
        onChange={choose}
      >
        {!source && <option value="">{messages.edit.branches.chooseSource}</option>}
        {type === 'date' && <option value={today}>{text.date.today}</option>}
        <SourceOptions sources={sources} />
      </SelectProperty>
      {type !== 'number' && (
        <div className={`margin${way === 'same' ? '' : ' margin--some'}`}>
          <SelectProperty
            id={`${name}-way`}
            label={text.margin}
            value={way}
            onChange={(chosen) =>
              write(chosen === 'same' ? 0 : (chosen === 'after' ? 1 : -1) * howMany(from))
            }
          >
            {(['same', 'after', 'before'] satisfies Way[]).map((each) => (
              <option key={each} value={each}>
                {text[type].ways[each]}
              </option>
            ))}
          </SelectProperty>
          {way !== 'same' && (
            <NumberProperty
              id={`${name}-plus`}
              label={text.howMany}
              value={howMany(from)}
              min={1}
              max={mostPlus(type)}
              // Blank while somebody writes another one: until then it is the one that there was.
              onChange={(value) => value && write(way === 'after' ? value : -value, `${name} plus`)}
            />
          )}
        </div>
      )}
      <p className="prop__help">
        {exampleOf(question, name, from)} {!isFromToday(from) && text.ifBlank}
      </p>
    </div>
  )
}

const howMany = ({ plus = 1 }: LimitFrom) => Math.abs(plus)

/** With an answer that could be, so that nobody has to think whether the same day is also good. */
const samples = { number: 10, date: '2027-03-10', time: '10:00' }

function exampleOf(question: Limited, name: Name, from: LimitFrom): string {
  const type = typeIn(question)
  const say = (value: number | string) =>
    question.type === 'number'
      ? formatAmount(value, question.unit)
      : type === 'date'
        ? formatDay(value)
        : `${value}`
  const sample = samples[type]
  const words = isFromToday(from) ? text.date.exampleToday : text[type].example
  return words[name](say(sample), say(placeOfLimit(from, sample)!))
}
