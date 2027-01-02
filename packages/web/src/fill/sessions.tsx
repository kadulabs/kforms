import {
  formatWeekday,
  type Session,
  sessionsOf,
  type Timetable,
  totalText,
  weekdayOf,
} from '@kaduforms/core'
import { Fragment } from 'react'
import { Icon } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'
import type { Schedule } from './written.ts'

/** With more, nobody looks at all of them: they are in the spreadsheet of who has the form. */
const mostSeen = 120

interface Props {
  question: Schedule
  /** Nothing, while it is half done. */
  answer: Timetable | undefined
  /** It changes while somebody fills it in. */
  isLive?: boolean
}

/** All the dates that come out of a schedule, and the ones that do not count. */
export function Sessions({ question, answer, isLive = false }: Props) {
  const { fill, when, language } = useWords()
  const langOf = useLang()
  const text = fill.schedule
  const { sessions, off } = answer ? sessionsOf(question, answer) : { sessions: [], off: [] }
  // In one year, it is already said above.
  const hasYear = answer !== undefined && answer.from.slice(0, 4) !== answer.to.slice(0, 4)
  const dayText = (day: string) => when.short(new Date(`${day}T12:00:00`), hasYear)
  const total = <strong>{sessions.length > 0 ? totalText(sessions, language) : text.waiting}</strong>
  return (
    <div className="sessions">
      {isLive ? (
        <output className={sessions.length > 0 ? 'sessions__total' : 'sessions__waiting'}>{total}</output>
      ) : (
        <p className="sessions__total">{total}</p>
      )}
      {off.length > 0 && (
        <div className="sessions__off">
          <p>{text.off}</p>
          <ul>
            {byReason(off).map(({ why, days }) => (
              <li key={days[0]}>
                <span lang={langOf(why)}>{why}</span>
                {': '}
                {days.length > 2
                  ? `${dayText(days[0]!)} – ${dayText(days.at(-1)!)}`
                  : days.map(dayText).join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}
      {sessions.length > 0 && (
        <details className="fold sessions__all">
          <summary>
            {text.dates}
            <Icon name="menu" />
          </summary>
          <ol>
            {sessions.slice(0, mostSeen).map((session) => (
              <li key={`${session.day} ${session.start}`}>{sessionText(session, dayText, language)}</li>
            ))}
          </ol>
          {sessions.length > mostSeen && <p>{text.more(sessions.length - mostSeen)}</p>}
        </details>
      )}
    </div>
  )
}

/** Such as `lunes 1 feb, 10:00–12:00`. */
const sessionText = ({ day, start, end }: Session, dayText: (day: string) => string, language: string) => (
  <Fragment>
    {formatWeekday(weekdayOf(day), language)} {dayText(day)}, <span>{`${start}–${end}`}</span>
  </Fragment>
)

/** The days one after another with the same reason go together. */
function byReason(off: { day: string; why: string }[]): { why: string; days: string[] }[] {
  const groups: { why: string; days: string[] }[] = []
  for (const { day, why } of off) {
    const last = groups.at(-1)
    if (last?.why === why) last.days.push(day)
    else groups.push({ why, days: [day] })
  }
  return groups
}
