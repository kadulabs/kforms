import { type DayOff, formatWeekday, mostDaysOff, newDayOff, type Question, weekdays } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { CheckProperty, DateProperty, Pair, TimeProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { LimitsProperty } from './limit-properties.tsx'
import { ListProperty } from './options.tsx'

const text = messages.edit.properties.question.schedule

type Schedule = Extract<Question, { type: 'schedule' }>
interface Props {
  question: Schedule
  onChange: (changes: { [Name in keyof Schedule]?: Schedule[Name] | undefined }, field?: string) => void
}

/** Between which days it can be, which ones of the week, at what times, and when there is nothing. */
export function ScheduleProperties({ question, onChange }: Props) {
  const { days = [...weekdays], earliest, latest, daysOff = [] } = question
  return (
    <>
      <LimitsProperty question={question} />
      <fieldset className="prop">
        <legend className="question__label">{text.days}</legend>
        <div className="options options--days">
          {weekdays.map((day) => (
            <CheckProperty
              key={day}
              label={capital(formatWeekday(day))}
              isChecked={days.includes(day)}
              onChange={(isChecked) =>
                onChange({
                  days: weekdays.filter((each) => (each === day ? isChecked : days.includes(each))),
                })
              }
            />
          ))}
        </div>
      </fieldset>
      <Pair help={text.hoursHelp}>
        <TimeProperty
          id="earliest"
          label={text.earliest}
          value={earliest}
          onChange={(next) => onChange({ earliest: next }, 'earliest')}
        />
        <TimeProperty
          id="latest"
          label={text.latest}
          value={latest}
          onChange={(next) => onChange({ latest: next }, 'latest')}
        />
      </Pair>
      <ListProperty<DayOff>
        names={text.daysOff}
        items={daysOff}
        newItem={(label = '') => ({ ...newDayOff(), label })}
        fieldOf={ids.dayOff}
        help={text.daysOffHelp}
        most={mostDaysOff}
        className="day-off"
        renderBeside={(item) => (
          <DayOffDates
            dayOff={item}
            onChange={(next, field) =>
              onChange(
                { daysOff: daysOff.map((each) => (each.id === item.id ? next : each)) },
                `${item.id} ${field}`,
              )
            }
          />
        )}
        onChange={(next, field) => onChange({ daysOff: next.length > 0 ? next : undefined }, field)}
      />
    </>
  )
}

interface DatesProps {
  dayOff: DayOff
  onChange: (dayOff: DayOff, field: string) => void
}

/** From which day, and until which one if there are several. */
function DayOffDates({ dayOff, onChange }: DatesProps) {
  const { id, label, from, to } = dayOff
  const place = ids.dayOff(id)
  const write = (changes: { from?: string | undefined; to?: string | undefined }, field: string) => {
    const next = { from, to, ...changes }
    onChange({ id, label, ...(next.from && { from: next.from }), ...(next.to && { to: next.to }) }, field)
  }
  return (
    <div className="day-off__dates">
      <Pair help={text.dayOff.toHelp}>
        <DateProperty
          id={`${place}-from`}
          label={text.dayOff.from}
          value={from}
          onChange={(next) => write({ from: next }, 'from')}
        />
        <DateProperty
          id={`${place}-to`}
          label={text.dayOff.to}
          value={to}
          onChange={(next) => write({ to: next }, 'to')}
        />
      </Pair>
    </div>
  )
}

const capital = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)
