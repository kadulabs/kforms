import type { RunningAttempt } from '@kaduforms/api'
import { finishAttempt, type Refusal, saveAttempt } from '../api.ts'
import type { Clock, ClockState } from './clock.ts'
import { languageToSend } from '../words/choice.ts'
import { fromValues, toValues, type Written } from './written.ts'

// With a time limit, what is written is kept in the server: if this browser does not come back, it is sent from there.

/** After the first change since the last time, in milliseconds. */
const wait = 2000
/** After it has failed. */
const longWait = 5000

export interface Attempt extends Clock {
  written: () => Written
  write: (written: Written) => void
  finish: (answers: Record<string, unknown>) => ReturnType<typeof finishAttempt>
}

/** What is being answered, from what the server has of it. */
export function goOn(
  { id, form, minutes, secondsLeft, answers }: RunningAttempt,
  server = { save: saveAttempt, finish: finishAttempt },
): Attempt {
  const toSend = (values: Record<string, unknown>) => ({ answers: values, language: languageToSend(form) })
  let written = fromValues(answers)
  let kept = written
  let state: ClockState = { endsAt: endOf(secondsLeft), saving: 'saved' }
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined
  let isFinished = false
  let onChange: (() => void) | undefined

  const change = (next: Partial<ClockState>) => {
    state = { ...state, ...next }
    onChange?.()
  }
  const saveLater = (after: number) => {
    timer ??= setTimeout(() => void save(), after)
  }

  const saveOnce = async () => {
    const sent = written
    const result = await server.save(id, toSend(toValues(form, sent))).catch((): Refusal => ({ status: 0 }))
    if (isFinished) return
    if (!isRefused(result)) {
      kept = sent
      change({ endsAt: endOf(result.secondsLeft), saving: written === kept ? 'saved' : 'saving' })
      if (written !== kept) saveLater(wait)
    } else if (result.status === 410) change({ endsAt: 0 })
    else {
      change({ saving: 'failed' })
      saveLater(longWait)
    }
  }
  /** Now. Only one at the same time, so that an older one does not arrive later. */
  const save = async () => {
    clearTimeout(timer)
    timer = undefined
    if (isFinished) return
    running ??= saveOnce().finally(() => (running = undefined))
    await running
  }

  // The page can be closed without saying anything more. What is sent then arrives, although nobody waits for it.
  const leave = () => {
    if (written !== kept && !isFinished)
      void server.save(id, toSend(toValues(form, written)), { isLeaving: true }).catch(() => undefined)
  }

  return {
    minutes,
    read: () => state,
    written: () => written,
    write(next) {
      if (next === written || isFinished) return
      written = next
      if (state.saving !== 'failed') change({ saving: 'saving' })
      saveLater(wait)
    },
    async finish(last) {
      const result = await server.finish(id, toSend(last))
      if (!isRefused(result)) {
        isFinished = true
        clearTimeout(timer)
      }
      return result
    },
    watch(listener) {
      onChange = listener
      // While it was hidden, the clock of the browser can have stopped, and the form can have been closed.
      const look = () => (document.visibilityState === 'visible' ? void save() : leave())
      addEventListener('pagehide', leave)
      document.addEventListener('visibilitychange', look)
      return () => {
        removeEventListener('pagehide', leave)
        document.removeEventListener('visibilitychange', look)
        leave()
        onChange = undefined
      }
    },
  }
}

const endOf = (secondsLeft: number) => Date.now() + secondsLeft * 1000
const isRefused = (result: object): result is Refusal => 'status' in result
