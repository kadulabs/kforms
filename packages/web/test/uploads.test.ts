import type { ArrivedFile } from '@kaduforms/api'
import { checkPage, type Form, newForm } from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import type { Refusal } from '../src/api.ts'
import {
  type Attach,
  attachedTo,
  canTryAgain,
  type FileQuestion,
  startUploads,
  withFile,
  withoutFiles,
  withUploads,
} from '../src/fill/uploads.ts'
import type { Written } from '../src/fill/written.ts'

const letter: FileQuestion = { id: 'letter', type: 'file', label: 'Carta', required: true, maxFiles: 3 }
const form: Form = {
  ...newForm('Ayudas'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [letter, { id: 'name', type: 'text', label: 'Nombre' }] }],
    },
  ],
}
const fileOf = (name: string, size = 10) => new File(['x'.repeat(size)], name)
const tomorrow = new Date(Date.now() + 86_400_000).toISOString()
const arrivedAs = ({ name, size }: File): ArrivedFile => ({
  id: crypto.randomUUID(),
  name,
  size,
  until: tomorrow,
})

/** A form where files are attached, with a server that answers when the test says it. */
function start(written: Written = {}) {
  const sent: {
    file: File
    signal: AbortSignal
    onProgress: (part: number) => void
    answer: (answer?: Refusal | Error) => Promise<void>
  }[] = []
  const attach: Attach = (_question, file, { signal, onProgress }) =>
    new Promise((resolve, reject) => {
      const answer = async (value?: Refusal | Error) => {
        if (value instanceof Error) reject(value)
        else resolve(value ?? arrivedAs(file))
        await new Promise((next) => setTimeout(next))
      }
      sent.push({ file, signal, onProgress, answer })
    })
  const now = { written }
  const uploads = startUploads(attach, (question, file, order) => {
    now.written = withFile(now.written, question, file, order)
  })
  const read = () => attachedTo('letter', now.written, uploads.read().uploads)
  return {
    uploads,
    sent,
    now,
    add: (names: string[], room = 3) =>
      uploads.add(
        letter,
        names.map((name) => fileOf(name)),
        room,
        50,
      ),
    states: () => read().map(({ name, state }) => `${name}: ${state}`),
    read,
    problems: () =>
      checkPage(form.pages[0]!, withUploads(form, now.written, uploads.read().uploads)).problems,
  }
}

describe('while they go to the server', () => {
  test('each one is seen in the order in which it was chosen, whichever arrives first', async () => {
    const { add, sent, states, now } = start()
    add(['a.pdf', 'b.pdf', 'c.pdf'])
    expect(states()).toEqual(['a.pdf: sending', 'b.pdf: sending', 'c.pdf: sending'])
    sent[1]!.onProgress(0.5)
    sent[1]!.onProgress(1)
    expect(states()[1]).toBe('b.pdf: checking')
    await sent[1]!.answer()
    await sent[2]!.answer()
    await sent[0]!.answer()
    expect(states()).toEqual(['a.pdf: kept', 'b.pdf: kept', 'c.pdf: kept'])
    expect((now.written.letter as ArrivedFile[]).map(({ name }) => name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf'])
  })

  test('the ones that were there go first, and the line of each one is always the same', async () => {
    const before = arrivedAs(fileOf('before.pdf'))
    const { add, sent, states, read } = start({ letter: [before] })
    add(['a.pdf'], 2)
    const { key } = read()[1]!
    await sent[0]!.answer()
    expect(states()).toEqual(['before.pdf: kept', 'a.pdf: kept'])
    expect(read()[1]!.key).toBe(key)
  })

  test('who is waiting can go on, but not with one that has failed', async () => {
    const { add, sent, problems, uploads, read } = start()
    expect(problems()).toMatchObject([{ code: 'missing' }])
    add(['a.pdf'])
    expect(problems()).toEqual([])
    await sent[0]!.answer(new Error('offline'))
    expect(problems()).toMatchObject([{ code: 'wrong-kind', question: 'letter' }])
    const { problem, key } = read()[0]!
    expect(problem).toEqual({ code: 'cut' })
    expect(canTryAgain(problem!)).toBe(true)
    uploads.tryAgain(key)
    expect(read()[0]).not.toHaveProperty('problem')
    await sent[1]!.answer()
    expect(problems()).toEqual([])
  })

  test.each<[Refusal, string]>([
    [{ status: 422, error: 'infected' }, 'infected'],
    [{ status: 503, error: 'not_scanned' }, 'not-scanned'],
    [{ status: 413 }, 'too-heavy'],
    [{ status: 401, error: 'not_signed_in' }, 'signed-out'],
    [{ status: 429, error: 'too_many_requests' }, 'busy'],
    [{ status: 500, error: 'internal' }, 'failed'],
    [{ status: 410, error: 'closed' }, 'refused'],
  ])('%j is said as %s', async (refusal, code) => {
    const { add, sent, read } = start()
    add(['a.pdf'])
    await sent[0]!.answer(refusal)
    expect(read()[0]!.problem).toEqual({ code })
  })

  test('one that cannot be sent does not leave the browser', () => {
    const { uploads, sent, states, read } = start()
    uploads.add(
      letter,
      [fileOf('juego.exe'), fileOf('vacío.pdf', 0), fileOf('a.pdf'), fileOf('b.pdf')],
      1,
      50,
    )
    expect(states()).toEqual(['juego.exe: failed', 'vacío.pdf: failed', 'a.pdf: sending', 'b.pdf: failed'])
    expect(read().map(({ problem }) => problem?.code)).toEqual([
      'program',
      'empty-file',
      undefined,
      'no-room',
    ])
    expect(sent.map(({ file }) => file.name)).toEqual(['a.pdf'])
  })

  test('one that is taken away stops, and it is not there even if it arrives', async () => {
    const { add, sent, states, uploads, read, now } = start()
    add(['a.pdf', 'b.pdf'])
    uploads.remove(read()[0]!.key)
    expect(sent[0]!.signal.aborted).toBe(true)
    await sent[0]!.answer()
    expect(states()).toEqual(['b.pdf: sending'])
    expect(now.written).toEqual({})
    uploads.stop()
    expect(sent[1]!.signal.aborted).toBe(true)
  })

  test('the last thing that has happened is known, to say it', async () => {
    const { add, sent, uploads } = start()
    const last = () => {
      const { file, state } = uploads.read().last!
      return `${file.name}: ${state}`
    }
    add(['a.pdf', 'b.pdf'])
    expect(last()).toBe('b.pdf: sending')
    await sent[0]!.answer()
    expect(last()).toBe('a.pdf: arrived')
    sent[1]!.onProgress(1)
    expect(last()).toBe('a.pdf: arrived')
  })
})

describe('what is already in the server', () => {
  const file = arrivedAs(fileOf('a.pdf'))

  test('after some days it is no longer there, and it is said', () => {
    const old = { ...file, until: '2026-01-01T00:00:00.000Z' }
    const [seen] = attachedTo('letter', { letter: [old] }, [])
    expect(seen).toMatchObject({ state: 'failed', problem: { code: 'gone' } })
    expect(canTryAgain(seen!.problem!)).toBe(false)
  })

  test('what was sent before, and is being changed, has no limit', () => {
    const { until: _, ...sent } = file
    const written = withoutFiles(form, { letter: [sent, file], name: 'Ana' })
    expect(attachedTo('letter', written, []).map(({ state }) => state)).toEqual(['kept', 'failed'])
    expect(written.name).toBe('Ana')
  })

  test('what was written when the question was of another type is left out', () => {
    expect(withUploads(form, { letter: 'Una carta', name: 'Ana' })).toEqual({ name: 'Ana' })
  })
})
