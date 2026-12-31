import type { SavedDraft } from '@kforms/api'
import { type Form, newForm } from '@kforms/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createSaver, type SaveStatus } from '../src/edit/saver.ts'

const form = newForm('Uno')
const titled = (title: string): Form => ({ ...form, title })

/** A server that answers when the test says it. */
function start() {
  const sent: {
    address: string
    title: string
    revision: number
    answer: (answer: SavedDraft | number | Error) => void
  }[] = []
  const statuses: SaveStatus['kind'][] = []
  const last = { form: titled('Theirs'), revision: 7, savedAt: '2027-03-15T10:46:00.000Z', id: 'id' }
  const saver = createSaver(
    { form, revision: 1, address: 'form' },
    {
      save: (address, next, revision) =>
        new Promise((resolve, reject) => {
          const answer = (value: SavedDraft | number | Error) =>
            value instanceof Error ? reject(value) : resolve(value)
          sent.push({ address, title: next.title, revision, answer })
        }),
      readLast: async () => last,
      onStatus: (status) => void statuses.push(status.kind),
    },
  )
  /** The answer to the last thing that was sent. */
  const answer = async (value: SavedDraft | number | Error) => {
    sent.at(-1)!.answer(value)
    await vi.advanceTimersByTimeAsync(0)
  }
  const titles = () => sent.map(({ title, revision }) => `${title} ${revision}`)
  return { saver, statuses, last, answer, titles, sent }
}
const saved = (revision: number) => ({ revision, savedAt: '2027-03-15T10:00:00.000Z' })
const aSecond = () => vi.advanceTimersByTimeAsync(1000)

const inConflict = async () => {
  const all = start()
  all.saver.change(titled('Mine'))
  await aSecond()
  await all.answer(409)
  expect(all.statuses.at(-1)).toBe('conflict')
  return all
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('what is changed is saved alone', () => {
  test('a second after the last change, and only once', async () => {
    const { saver, statuses, answer, titles } = start()
    saver.change(titled('D'))
    await vi.advanceTimersByTimeAsync(900)
    saver.change(titled('Do'))
    await vi.advanceTimersByTimeAsync(900)
    expect(titles()).toEqual([])
    await aSecond()
    expect(titles()).toEqual(['Do 1'])
    expect(statuses.at(-1)).toBe('saving')
    await answer(saved(2))
    expect(statuses.at(-1)).toBe('saved')
    await aSecond()
    expect(titles()).toHaveLength(1)
  })

  test('what changes in the meantime goes after, from the new revision', async () => {
    const { saver, statuses, answer, titles } = start()
    saver.change(titled('Dos'))
    await aSecond()
    saver.change(titled('Tres'))
    await aSecond()
    expect(titles()).toEqual(['Dos 1'])
    await answer(saved(2))
    expect(titles()).toEqual(['Dos 1', 'Tres 2'])
    expect(statuses.at(-1)).toBe('saving')
    await answer(saved(3))
    expect(statuses.at(-1)).toBe('saved')
  })

  test('to go back to what is saved does not send anything', async () => {
    const { saver, statuses, titles } = start()
    saver.change(titled('Dos'))
    saver.change(form)
    await aSecond()
    expect(titles()).toEqual([])
    expect(statuses.at(-1)).toBe('saved')
  })

  test('without waiting, when somebody leaves', async () => {
    const { saver, answer, titles } = start()
    saver.change(titled('Dos'))
    const flushed = saver.flush()
    expect(titles()).toEqual(['Dos 1'])
    await answer(saved(2))
    expect(await flushed).toBe(true)
    expect(await saver.flush()).toBe(true)
  })
})

test('if the address changes, the next ones go to the new one', async () => {
  const { saver, sent } = start()
  saver.moveTo('other')
  saver.change(titled('Dos'))
  await aSecond()
  expect(sent.map(({ address }) => address)).toEqual(['other'])
})

describe('when it cannot be saved', () => {
  test('it says it, and tries again when somebody asks or changes something', async () => {
    const { saver, statuses, answer, titles } = start()
    saver.change(titled('Dos'))
    const flushed = saver.flush()
    await answer(new Error('no connection'))
    expect([await flushed, statuses.at(-1)]).toEqual([false, 'failed'])
    void saver.flush()
    expect(titles()).toEqual(['Dos 1', 'Dos 1'])
    await answer(500)
    expect(statuses.at(-1)).toBe('failed')
    saver.change(titled('Tres'))
    await aSecond()
    await answer(saved(2))
    expect([titles().at(-1), statuses.at(-1)]).toEqual(['Tres 1', 'saved'])
  })

  test('if the session has ended, it says it', async () => {
    const { saver, statuses, answer } = start()
    saver.change(titled('Dos'))
    await aSecond()
    await answer(401)
    expect(statuses.at(-1)).toBe('signed-out')
  })
})

describe('when it was changed in another window', () => {
  test('nothing more is sent until one is chosen', async () => {
    const { saver, titles } = await inConflict()
    saver.change(titled('Mine too'))
    await aSecond()
    expect(await saver.flush()).toBe(false)
    expect(titles()).toHaveLength(1)
  })

  test('to go on with this one', async () => {
    const { saver, statuses, answer, titles } = await inConflict()
    saver.keepMine()
    expect(titles().at(-1)).toBe('Mine 7')
    await answer(saved(8))
    expect(statuses.at(-1)).toBe('saved')
  })

  test('to go on with the other one', async () => {
    const { saver, statuses, titles, last } = await inConflict()
    expect(saver.takeTheirs()).toBe(last.form)
    expect(statuses.at(-1)).toBe('saved')
    // The page changes to it, and that is not a change.
    saver.change(last.form)
    await aSecond()
    expect(titles()).toHaveLength(1)
    // And it can be undone.
    saver.change(titled('Mine'))
    await aSecond()
    expect(titles().at(-1)).toBe('Mine 7')
  })
})
