import {
  type AnswerProblem,
  cellProblemText,
  checkAnswer,
  type Question,
  type TableColumn,
  type Timetable,
} from '@kaduforms/core'
import type { ReactNode } from 'react'
import { Icon } from '../pages/parts.tsx'
import { useWords } from '../words/reading-in.tsx'
import { hoursOf } from './hours.ts'
import { type CellField, Rows } from './rows.tsx'
import { Sessions } from './sessions.tsx'
import { scheduleIn, type Schedule as ScheduleQuestion, toValue, type WrittenSchedule } from './written.ts'

interface Props {
  question: ScheduleQuestion
  id: string
  value: unknown
  problem: AnswerProblem | undefined
  onChange: (value: WrittenSchedule) => void
  children: (field: CellField) => ReactNode
}

/** From one day to another one, and the hours of each week: as the rows of a table. What comes out is said beside it. */
export function Schedule({ question, id, value, problem, onChange, children: fieldOf }: Props) {
  const { fill, language } = useWords()
  const text = fill.schedule
  const written = scheduleIn(value)
  const answer = checkAnswer(question, toValue(question, value)).answer as Timetable | undefined
  const dayField = (name: 'from' | 'to') => {
    const column: TableColumn = { id: name, type: 'date', label: text[name] }
    // The summary of the errors goes to the first one.
    const field = name === 'from' ? id : `${id}-${name}`
    const wrong = problem?.cells?.find((each) => each.column === name)
    return (
      <div className="schedule__day">
        <label className="rows__label" htmlFor={field}>
          {column.label}
        </label>
        {fieldOf({
          question: { ...column, id: field, ...(question.required && { required: true }) } as Question,
          id: field,
          value: written[name],
          problem: wrong && { code: wrong.code },
          describedBy: wrong && `${field}-error`,
          onChange: (next) => onChange({ ...written, [name]: next as string }),
        })}
        {wrong && (
          <p className="question__error" id={`${field}-error`}>
            <Icon name="alert" />
            <span>
              <span className="visually-hidden">{fill.error}</span> {cellProblemText(wrong, column, language)}
            </span>
          </p>
        )}
      </div>
    )
  }
  return (
    <div className="schedule">
      <div className="schedule__fields">
        <div className="schedule__period">
          {dayField('from')}
          {dayField('to')}
        </div>
        <Rows
          question={hoursOf(question, { fill, language }, written.slots.length)}
          id={`${id}-hours`}
          value={written.slots}
          problem={problem}
          onChange={(slots) => onChange({ ...written, slots })}
        >
          {fieldOf}
        </Rows>
      </div>
      <Sessions question={question} answer={answer} isLive />
    </div>
  )
}
