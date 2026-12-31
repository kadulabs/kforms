import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { type Clock, type ClockState, inWords, shortTime, timeLeft } from './clock.ts'

const text = messages.fill.time

/** When it is said to who does not see it, in minutes. */
const warnings = [5, 1]

const never = () => () => undefined
/** How a clock is now. Nothing without a time limit. */
export const useClock = (clock: Clock | undefined): ClockState | undefined =>
  useSyncExternalStore(clock?.watch ?? never, () => clock?.read())

interface Props {
  /** All that there was. */
  minutes: number
  endsAt: number
  /** Once. */
  onOver: () => void
}

/** The time that is left, always in sight. */
export function TimeLeft({ minutes: total, endsAt, onOver }: Props) {
  const [seconds, setSeconds] = useState(() => secondsUntil(endsAt))
  const [warning, setWarning] = useState<number>()
  useEffect(() => {
    let last = secondsUntil(endsAt)
    const look = () => {
      const now = secondsUntil(endsAt)
      const passed = warnings.findLast((minutes) => last > minutes * 60 && now <= minutes * 60)
      if (passed) setWarning(passed)
      last = now
      setSeconds(now)
    }
    look()
    const timer = setInterval(look, 1000)
    return () => clearInterval(timer)
  }, [endsAt])
  const hasEnded = useRef(false)
  useEffect(() => {
    if (seconds > 0 || hasEnded.current) return
    hasEnded.current = true
    onOver()
  })

  return (
    <>
      <p className={`time-left${seconds <= 300 ? ' time-left--short' : ''}`}>
        <Icon name="clock" />
        <span>
          <span className="time-left__detail">{text.left(seconds > 60 && seconds <= 120)} </span>
          <strong>{timeLeft(seconds)}</strong>
          <span className="time-left__detail"> {text.of(shortTime(total))}</span>
        </span>
      </p>
      <p className="visually-hidden" role="status">
        {warning && text.warning(inWords(warning), warning)}
      </p>
    </>
  )
}

/** Whether the server has what is written. */
export const SavedThere = ({ saving }: Pick<ClockState, 'saving'>) =>
  saving && (
    <p className="saved">
      <Icon name={saving === 'failed' ? 'alert' : 'saved'} />
      <span>
        {saving === 'failed' ? messages.fill.notSaved : messages.edit[saving]}
        {saving === 'failed' && <span className="saved__detail"> {text.notSavedDetail}</span>}
      </span>
    </p>
  )

const secondsUntil = (date: number) => (date - Date.now()) / 1000
