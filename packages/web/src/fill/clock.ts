import { es } from '../words/es.ts'
import type { Words } from '../words/words.ts'

/** The time that there is to answer. */
export interface Clock {
  /** All that there was. */
  minutes: number
  read: () => ClockState
  /** What it returns stops it. */
  watch: (onChange: () => void) => () => void
}

export interface ClockState {
  /** In the time of this browser. It can change: the form can be closed before. */
  endsAt: number
  /** Whether the server has what is written. Nothing if nobody keeps it. */
  saving?: 'saved' | 'saving' | 'failed' | undefined
}

/** The one of a trial, that begins now. */
export function startClock(minutes: number): Clock {
  const state = { endsAt: Date.now() + minutes * 60_000 }
  return { minutes, read: () => state, watch: () => () => undefined }
}

/** Of a clock that ends in some seconds: `30 min`, `1 h 5 min`, `45 s`. The minute that has begun counts. */
export function timeLeft(seconds: number): string {
  return seconds <= 60 ? `${Math.max(Math.ceil(seconds), 0)} s` : shortTime(Math.ceil(seconds / 60))
}

/** An hour and a half is usually said in minutes. */
export function shortTime(minutes: number): string {
  if (minutes <= 120) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h${minutes % 60 > 0 ? ` ${minutes % 60} min` : ''}`
}

/** The same, to say it in a sentence: `30 minutos`, `2 horas y 5 minutos`. */
export const inWords = (minutes: number, { when }: Pick<Words, 'when'> = es): string =>
  minutes < 120 ? when.lasts(0, minutes) : when.lasts(Math.floor(minutes / 60), minutes % 60)
