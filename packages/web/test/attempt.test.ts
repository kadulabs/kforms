import type { RunningAttempt, SavedAttempt, SentAttempt } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Refusal } from '../src/api.ts'
import { goOn } from '../src/fill/attempt.ts'
import { inWords, timeLeft } from '../src/fill/clock.ts'

const form: Form = {
  ...newForm('Examen'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'what', type: 'text', label: '¿Qué es?', required: true },
            { id: 'many', type: 'number', label: '¿Cuántos?', required: false, decimals: true },
          ],
        },
      ],
    },
  ],
}
const running: RunningAttempt = {
  id: 'the-id',
  slug: 'exam',
  version: 1,
  form,
  minutes: 30,
  secondsLeft: 1500,
  answers: { what: 'Una', many: 2.5 },
}

/** A server that answers when the test says it. */
function start() {
  const sent: {
    answers: Record<string, unknown>
    isLeaving: boolean
    answer: (answer: SavedAttempt | Refusal | Error) => void
  }[] = []
  const attempt = goOn(running, {
    save: (_id, { answers }, { isLeaving = false } = {}) =>
      new Promise((resolve, reject) => {
        const answer = (value: SavedAttempt | Refusal | Error) =>
          value instanceof Error ? reject(value) : resolve(value)
        sent.push({ answers, isLeaving, answer })
      }),
    finish: async () => ({ slug: 'exam' }) as SentAttempt,
  })
  const answer = async (value: SavedAttempt | Refusal | Error) => {
    sent.at(-1)!.answer(value)
    await vi.advanceTimersByTimeAsync(0)
  }
  return { attempt, sent, answer, saving: () => attempt.read().saving }
}
const later = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('what is written with a time limit', () => {
  test('begins as it was', () => {
    const { attempt, saving } = start()
    expect(attempt.written()).toEqual({ what: 'Una', many: '2,5' })
    expect((attempt.read().endsAt - Date.now()) / 1000).toBe(1500)
    expect(saving()).toBe('saved')
  })

  test('is saved a while after the first change, with all that there is then', async () => {
    const { attempt, sent, answer, saving } = start()
    attempt.write({ what: 'Una c' })
    await later(1)
    attempt.write({ what: 'Una cosa', many: '3' })
    expect(sent).toEqual([])
    await later(1)
    expect(sent.map(({ answers }) => answers)).toEqual([{ what: 'Una cosa', many: 3 }])
    expect(saving()).toBe('saving')
    // The form is going to be closed before.
    await answer({ secondsLeft: 60 })
    expect(saving()).toBe('saved')
    expect((attempt.read().endsAt - Date.now()) / 1000).toBe(60)
    await later(60)
    expect(sent).toHaveLength(1)
  })

  test('is saved again if something has changed in the meantime, one after another', async () => {
    const { attempt, sent, answer, saving } = start()
    attempt.write({ what: 'Una' })
    await later(2)
    attempt.write({ what: 'Dos' })
    await later(10)
    expect(sent).toHaveLength(1)
    await answer({ secondsLeft: 60 })
    expect(saving()).toBe('saving')
    await later(2)
    expect(sent.map(({ answers }) => answers.what)).toEqual(['Una', 'Dos'])
  })

  test('is tried again if there is no connection', async () => {
    const { attempt, sent, answer, saving } = start()
    attempt.write({ what: 'Una' })
    await later(2)
    await answer(new Error('There is no connection'))
    expect(saving()).toBe('failed')
    attempt.write({ what: 'Dos' })
    expect(saving()).toBe('failed')
    await later(5)
    expect(sent.at(-1)!.answers).toEqual({ what: 'Dos' })
    await answer({ secondsLeft: 60 })
    expect(saving()).toBe('saved')
  })

  test('ends when the server says that there is no more time', async () => {
    const { attempt, answer } = start()
    attempt.write({ what: 'Una' })
    await later(2)
    await answer({ status: 410, error: 'time_over' })
    expect(attempt.read().endsAt).toBe(0)
  })

  test('is not saved after sending it', async () => {
    const { attempt, sent } = start()
    attempt.write({ what: 'Una' })
    await attempt.finish({ what: 'Una' })
    attempt.write({})
    await later(10)
    expect(sent).toEqual([])
  })
})

test.each([
  [1800, '30 min'],
  [1741, '30 min'],
  [1740, '29 min'],
  [61, '2 min'],
  [60, '60 s'],
  [0.4, '1 s'],
  [-3, '0 s'],
  [90 * 60, '90 min'],
  [121 * 60, '2 h 1 min'],
  [24 * 3600, '24 h'],
])('%s seconds are read as %s', (seconds, text) => expect(timeLeft(seconds)).toBe(text))

test.each([
  [1, '1 minuto'],
  [30, '30 minutos'],
  [120, '2 horas'],
  [121, '2 horas y 1 minuto'],
])('%s minutes are said as %s', (minutes, text) => expect(inWords(minutes)).toBe(text))
