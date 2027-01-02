import type { QuestionResults } from '@kaduforms/api'
import { type Form, formatYesNo, makesGroups, type Only, type Question, questionsOf } from '@kaduforms/core'
import { useRef, useState } from 'react'
import { useToday } from '../fill/use-today.ts'
import { messages } from '../messages.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { shortDay } from '../when.ts'
import { groupsOfMarks } from './columns.tsx'
import { type Filter, isFiltering, useFilter } from './filter.ts'
import { canBePicked } from './picking.tsx'
import { es } from './words/es.ts'

const text = messages.results.narrow
const { compare } = messages.results

interface Props {
  form: Form
  results: QuestionResults[]
  /** How many there are of all of them, if they are not all. */
  count: string | undefined
}

/** Which submissions are counted: the ones of some days, and the ones that say something, that is chosen in the charts. */
export function Narrow({ form, results, count }: Props) {
  const { filter, look } = useFilter()
  const when = useRef<HTMLSelectElement>(null)
  const questions = questionsOf(form.pages)
  const isOn = isFiltering(filter)
  const { only, from: _from, to: _to, ...rest } = filter
  const { by } = rest
  const groups = questions.filter(makesGroups)
  const sayOnly = (each: Only) => {
    const question = questions.find(({ id }) => id === each.question)
    const of = results.find(({ id, isGone }) => id === each.question && !isGone)
    return { name: question?.label ?? text.goneQuestion, answers: text.answers(namesOf(each, question, of)) }
  }
  /** What is pressed goes away, and who uses the keyboard has to be somewhere. */
  const remove = (next: Filter) => {
    when.current!.focus()
    look(next)
  }
  const sum = isOn && (
    <>
      <span>{count}</span>
      <button type="button" className="link-button" onClick={() => remove({ ...rest, only: [] })}>
        {text.removeAll}
      </button>
    </>
  )
  const bar = (
    <section className={isOn ? 'narrow narrow--on' : 'narrow'} aria-label={text.label}>
      <Period selectRef={when} filter={filter} onChange={(period) => look({ ...rest, ...period, only })} />
      {only.map((each) => {
        const { name, answers } = sayOnly(each)
        return (
          <button
            type="button"
            key={each.question}
            className="narrow__by"
            onClick={() => remove({ ...filter, only: only.filter((other) => other !== each) })}
          >
            <span className="visually-hidden">{text.removeOne}</span>
            <span className="narrow__what">
              <span>{name}:</span> <strong>{answers}</strong>
            </span>
            <Icon name="close" />
          </button>
        )
      })}
      {sum && <p className="narrow__sum">{sum}</p>}
      {/* With only one question there is nothing to compare. */}
      {groups.length > 0 && questions.length > 1 && (
        <label className="narrow__when narrow__compare">
          {compare.by}
          <select
            className="input"
            value={groups.some(({ id }) => id === by) ? by : ''}
            onChange={({ target }) => look({ ...filter, by: target.value || undefined })}
          >
            <option value="">{compare.none}</option>
            {groups.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      )}
      {!isOn && questions.some(canBePicked) && (
        <p className="narrow__hint">{by === undefined ? text.hint : compare.hint}</p>
      )}
      {by !== undefined && (
        <p className="only-printed">{compare.printed(groups.find(({ id }) => id === by)?.label ?? '')}</p>
      )}
      {isOn && (
        <p className="only-printed">
          {text.printed(
            only.map(sayOnly),
            filter.from && shortDay(filter.from),
            filter.to && shortDay(filter.to),
          )}
        </p>
      )}
    </section>
  )
  return (
    <>
      {bar}
      {/* In a phone, the rest would take half of it. */}
      {sum && <p className="narrow__sum narrow__sum--alone">{sum}</p>}
    </>
  )
}

/** As they are in the chart. The ones that are no longer in the form, as they were. */
function namesOf({ answers }: Only, question: Question | undefined, results: QuestionResults | undefined) {
  if (question?.type === 'yes-no') return answers.map((each) => formatYesNo(each === 'yes', 'es'))
  if (question?.type === 'nps') {
    const groups = groupsOfMarks.filter(({ marks }) => marks.every((mark) => answers.includes(mark)))
    const isWhole = groups.flatMap(({ marks }) => marks).length === answers.length
    return isWhole ? groups.map(({ name }) => es.groups[name].name) : answers
  }
  const summary = results?.summary
  const options = [
    ...(summary?.kind === 'options' ? summary.options : []),
    ...(question && 'options' in question ? question.options : []),
  ]
  // In the order of the chart, and not in the one in which they have been pressed.
  const known = new Map(options.map(({ id, label }) => [id, label]))
  return options.length === 0
    ? answers.toSorted((a, b) => Number(a) - Number(b))
    : [...known].filter(([id]) => answers.includes(id)).map(([, label]) => label)
}

/** The day that there was some days before. */
const daysBefore = (day: string, days: number) =>
  new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10)
/** With today, the last ones. */
const lastDays = [7, 30]

interface PeriodProps {
  selectRef: React.RefObject<HTMLSelectElement | null>
  filter: Filter
  onChange: (period: Pick<Filter, 'from' | 'to'>) => void
}

function Period({ selectRef, filter: { from, to }, onChange }: PeriodProps) {
  const today = useToday(useInstallation().timeZone)
  /** Two days are going to be written, although there is none yet, or they are the ones of another choice. */
  const [isOwn, setIsOwn] = useState(false)
  const since = (days: number) => daysBefore(today, days - 1)
  const known = to ? undefined : lastDays.find((days) => since(days) === from)
  const choice = isOwn || ((from || to) && known === undefined) ? 'own' : `${known ?? 'any'}`
  return (
    <>
      <label className="narrow__when">
        {text.when}
        <select
          className="input"
          ref={selectRef}
          value={choice}
          onChange={({ target: { value } }) => {
            setIsOwn(value === 'own')
            if (value !== 'own') onChange(value === 'any' ? {} : { from: since(Number(value)) })
          }}
        >
          <option value="any">{text.anyDay}</option>
          {lastDays.map((days) => (
            <option key={days} value={days}>
              {text.lastDays(days)}
            </option>
          ))}
          <option value="own">{text.own}</option>
        </select>
      </label>
      {choice === 'own' && (
        <>
          <DayField label={text.from} day={from} onChange={(day) => onChange({ from: day, to })} />
          <DayField label={text.to} day={to} onChange={(day) => onChange({ from, to: day })} />
        </>
      )}
    </>
  )
}

interface DayFieldProps {
  label: string
  day: string | undefined
  onChange: (day: string | undefined) => void
}

/** While its year is being written, it is one of a long time ago: that is not looked for. */
const first = '1970'

function DayField({ label, day = '', onChange }: DayFieldProps) {
  const [written, setWritten] = useState({ day, value: day })
  // It has changed somewhere else, as when somebody goes back.
  if (written.day !== day) setWritten({ day, value: day })
  return (
    <label className="narrow__when">
      {label}
      <input
        type="date"
        className="input"
        value={written.value}
        onChange={({ target: { value } }) => {
          setWritten({ day, value })
          if (value === '' || value > first) onChange(value || undefined)
        }}
      />
    </label>
  )
}
