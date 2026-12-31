import type { DraftAuthor } from '@kaduforms/api'
import { change, changeForm, type Form, newForm, readText, remove, touchedIn } from '@kaduforms/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { type Arrival, createSaver, type SaveStatus, type Unsaved } from '../src/edit/saver.ts'

const form = newForm('Uno')
form.pages[0]!.blocks[0]!.questions = [
  { id: 'room', type: 'text', label: 'Aula' },
  { id: 'day', type: 'date', label: 'Día' },
]
const titled = (title: string, from = form): Form => changeForm(from, { title })
const labelled = (id: string, label: string, from = form) => change(from, id, { label })
const labelOf = (each: Form, id = 'room') => readText(each, `${id}.label`)?.text

/** Something takes a while to arrive. */
const travel = () => new Promise((resolve) => setTimeout(resolve, 50))

/** A server that keeps one draft, as the real one does. */
function startServer() {
  const server = {
    form,
    revision: 1,
    authors: [] as (Omit<DraftAuthor, 'isYou'> & { who: string })[],
    /** What it answers to everything. */
    problem: undefined as number | 'no connection' | undefined,
    /** It does what it is asked, and nobody receives its answer. */
    isDeaf: false,
    /** What has been saved, with its address and the revision that it was made from. */
    saved: [] as string[],
  }
  const check = () => {
    if (server.problem === 'no connection') throw new Error('no connection')
    return server.problem
  }
  const connect = (who: string, unsaved?: Unsaved) => {
    const statuses: SaveStatus['kind'][] = []
    const arrivals: Arrival[] = []
    const kept: (Unsaved | undefined)[] = []
    const readNow = () => ({
      form: server.form,
      revision: server.revision,
      authors: server.authors.map(({ who: author, ...rest }) => ({ ...rest, isYou: author === who })),
      id: 'id',
      savedAt: '2027-03-15T10:46:00.000Z',
    })
    const saver = createSaver(
      { ...readNow(), address: 'form', unsaved },
      {
        async save(address, next, revision) {
          await travel()
          const problem = check()
          if (problem !== undefined) return problem
          if (revision !== server.revision) return 409
          server.revision++
          for (const part of touchedIn(server.form, next)) {
            server.authors = server.authors.filter((each) => each.part !== part || each.who !== who)
            server.authors.unshift({ part, who, name: who, email: '', revision: server.revision })
          }
          server.form = next
          server.saved.push(`${address} ${next.title} ${revision}`)
          if (server.isDeaf) throw new Error('no answer')
          return { revision: server.revision, savedAt: '2027-03-15T10:00:00.000Z' }
        },
        async readLast() {
          await travel()
          return check() ?? readNow()
        },
        keep: (next) => void kept.push(next),
      },
    )
    const window = {
      saver,
      statuses,
      arrivals,
      kept,
      form: saver.first.form,
      undecided: saver.first.undecided,
    }
    const type = (next: (form: Form) => Form) => {
      window.form = next(window.form)
      saver.change(window.form)
    }
    saver.listen({
      onStatus: ({ kind }) => void statuses.push(kind),
      onUndecided: (next) => (window.undecided = next),
      onArrival: (arrival) => {
        arrivals.push(arrival)
        window.form = arrival.form
      },
    })
    return { window, saver, type, statuses, arrivals, kept }
  }
  return { server, connect }
}
const pass = (time: number) => vi.advanceTimersByTimeAsync(time)
const aWhile = () => pass(2000)

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('what is changed is saved alone', () => {
  test('a second after the last change, and only once', async () => {
    const { server, connect } = startServer()
    const { type, statuses } = connect('Inés')
    type(() => titled('D'))
    await pass(900)
    type(() => titled('Do'))
    await pass(900)
    expect(server.saved).toEqual([])
    expect(statuses).toEqual(['saving'])
    await pass(200)
    expect(server.saved).toEqual(['form Do 1'])
    expect(statuses).toEqual(['saving', 'saved'])
    await aWhile()
    expect(server.saved).toHaveLength(1)
  })

  test('what changes in the meantime goes after, from the new revision', async () => {
    const { server, connect } = startServer()
    const { type, statuses } = connect('Inés')
    type(() => titled('Dos'))
    await pass(1020)
    type(() => titled('Tres'))
    await aWhile()
    expect(server.saved).toEqual(['form Dos 1', 'form Tres 2'])
    expect(statuses).toEqual(['saving', 'saved'])
  })

  test('to go back to what is saved does not send anything', async () => {
    const { server, connect } = startServer()
    const { type, statuses } = connect('Inés')
    type(() => titled('Dos'))
    type(() => titled('Uno'))
    await aWhile()
    expect([server.saved, statuses.at(-1)]).toEqual([[], 'saved'])
  })

  test('without waiting, when somebody leaves', async () => {
    const { server, connect } = startServer()
    const { type, saver } = connect('Inés')
    type(() => titled('Dos'))
    const flushed = saver.flush()
    await pass(50)
    expect([await flushed, server.saved]).toEqual([true, ['form Dos 1']])
    expect(await saver.flush()).toBe(true)
  })

  test('if the address changes, to the new one', async () => {
    const { server, connect } = startServer()
    const { type, saver } = connect('Inés')
    saver.moveTo('other')
    type(() => titled('Dos'))
    await aWhile()
    expect(server.saved).toEqual(['other Dos 1'])
  })
})

/** Two people, and the first one already has something saved that the second one does not know. */
async function startTwo(first: (form: Form) => Form, second: (form: Form) => Form) {
  const { server, connect } = startServer()
  const [ines, marcos] = [connect('Inés'), connect('Marcos')]
  marcos.type(first)
  await aWhile()
  ines.type(second)
  await aWhile()
  return { server, connect, ines, marcos }
}

describe('two people at the same time', () => {
  test('what each one does is in the server, and in the two windows', async () => {
    const { server, ines, marcos } = await startTwo(
      (each) => labelled('room', 'Sala', each),
      (each) => labelled('day', 'Fecha', each),
    )
    expect([labelOf(server.form), labelOf(server.form, 'day')]).toEqual(['Sala', 'Fecha'])
    expect(ines.window.form).toEqual(server.form)
    expect(ines.arrivals).toMatchObject([
      { changes: { mine: 1, theirs: 1 }, clashes: 0, authors: [{ part: 'room', name: 'Marcos' }] },
    ])
    expect(labelOf(marcos.window.form, 'day')).toBe('Día')
    await Promise.all([marcos.saver.hear(server.revision), aWhile()])
    expect(marcos.window.form).toEqual(server.form)
    // Nothing has to be saved because of that.
    expect([server.revision, marcos.statuses]).toEqual([3, ['saving', 'saved']])
  })

  test('the same text: the server has the first one, until one is chosen', async () => {
    const { server, ines } = await startTwo(
      (each) => labelled('room', 'Suyo', each),
      (each) => labelled('room', 'Mío', labelled('day', 'Fecha', each)),
    )
    expect(ines.window.undecided).toMatchObject([
      { place: 'room.label', theirs: { text: 'Suyo' }, by: 'Marcos', wasOffline: false },
    ])
    expect([labelOf(ines.window.form), labelOf(server.form), labelOf(server.form, 'day')]).toEqual([
      'Mío',
      'Suyo',
      'Fecha',
    ])
    // What is not decided is also kept, for another day.
    expect(ines.kept.at(-1)).toMatchObject({ undecided: [{ place: 'room.label' }] })
    ines.type((each) => labelled('room', 'De los dos', each))
    await aWhile()
    expect(labelOf(server.form)).toBe('Suyo')
    ines.saver.decide('room.label')
    await aWhile()
    expect([labelOf(server.form), ines.window.undecided]).toEqual(['De los dos', []])
    expect(ines.kept.at(-1)).toBeUndefined()
  })

  test('to take the other one is to write it', async () => {
    const { server, ines } = await startTwo(
      (each) => labelled('room', 'Suyo', each),
      (each) => labelled('room', 'Mío', each),
    )
    const { revision } = server
    ines.type((each) => labelled('room', 'Suyo', each))
    await aWhile()
    expect([ines.window.undecided, server.revision]).toEqual([[], revision])
  })

  test('the other one goes on writing the same text', async () => {
    const { server, ines, marcos } = await startTwo(
      (each) => labelled('room', 'Suyo', each),
      (each) => labelled('room', 'Mío', each),
    )
    marcos.type((each) => labelled('room', 'Suyo y más', each))
    await aWhile()
    await Promise.all([ines.saver.hear(server.revision), aWhile()])
    expect(ines.window.undecided).toMatchObject([{ theirs: { text: 'Suyo y más' } }])
    expect(ines.window.form).toEqual(labelled('room', 'Mío'))
  })

  test('there is nothing to decide in what is not there any more', async () => {
    const { server, ines } = await startTwo(
      (each) => labelled('room', 'Suyo', each),
      (each) => labelled('room', 'Mío', each),
    )
    ines.type((each) => remove(each, 'room'))
    await aWhile()
    expect([ines.window.undecided, server.form]).toEqual([[], remove(form, 'room')])
  })

  test('the same person in two windows', async () => {
    const { connect, server } = startServer()
    const [one, other] = [connect('Inés'), connect('Inés')]
    one.type(() => labelled('room', 'Una'))
    await aWhile()
    other.type(() => labelled('room', 'Otra'))
    await aWhile()
    expect(other.window.undecided).toHaveLength(1)
    expect(other.window.undecided[0]!.by).toBeUndefined()
    expect(labelOf(server.form)).toBe('Una')
  })

  test('while something is being saved, the revision that there is can be ours', async () => {
    const { connect, server } = startServer()
    const { type, saver, arrivals, window } = connect('Inés')
    type(() => labelled('room', 'A'))
    await pass(1020)
    type(() => labelled('room', 'AB'))
    void saver.hear(2)
    await aWhile()
    expect([arrivals, window.undecided, labelOf(server.form)]).toEqual([[], [], 'AB'])
  })
})

describe('without a connection', () => {
  test('it goes on in this browser, and then all of it is together', async () => {
    const { connect, server } = startServer()
    const [ines, marcos] = [connect('Inés'), connect('Marcos')]
    server.problem = 'no connection'
    ines.type((each) => labelled('room', 'Sala', each))
    await aWhile()
    ines.type((each) => titled('Aulas', each))
    await aWhile()
    expect(ines.statuses).toEqual(['saving', 'offline'])
    expect(ines.kept.at(-1)).toMatchObject({ base: form, revision: 1, form: { title: 'Aulas' } })

    server.problem = undefined
    marcos.type((each) => labelled('day', 'Fecha', each))
    await aWhile()
    await Promise.all([ines.saver.hear(server.revision), aWhile()])
    expect(ines.statuses.at(-1)).toBe('saved')
    expect(ines.arrivals).toMatchObject([{ changes: { mine: 2, theirs: 1 }, wasOffline: true, clashes: 0 }])
    expect(server.form).toEqual(titled('Aulas', labelled('room', 'Sala', labelled('day', 'Fecha'))))
    expect(ines.kept.at(-1)).toBeUndefined()
  })

  test('also when nobody was changing anything', async () => {
    const { connect } = startServer()
    const { saver, statuses, arrivals, kept } = connect('Inés')
    saver.lose()
    expect([statuses, kept]).toEqual([['offline'], []])
    await Promise.all([saver.hear(1), aWhile()])
    expect(statuses.at(-1)).toBe('saved')
    expect(arrivals).toMatchObject([{ changes: { mine: 0, theirs: 0 } }])
  })

  test('the window is closed, and it is opened again another day', async () => {
    const { connect, server } = startServer()
    const ines = connect('Inés')
    server.problem = 'no connection'
    ines.type((each) => labelled('room', 'Sala', labelled('day', 'Mi día', each)))
    await aWhile()
    const unsaved = JSON.parse(JSON.stringify(ines.kept.at(-1))) as Unsaved
    server.problem = undefined
    connect('Marcos').type((each) => labelled('day', 'Su día', each))
    await aWhile()

    const again = connect('Inés', unsaved)
    expect(again.saver.first).toMatchObject({
      form: labelled('room', 'Sala', labelled('day', 'Mi día')),
      undecided: [{ place: 'day.label', by: 'Marcos', wasOffline: true }],
      arrival: { changes: { mine: 2, theirs: 1 } },
    })
    await aWhile()
    expect(server.form).toEqual(labelled('room', 'Sala', labelled('day', 'Su día')))
    expect(again.kept.at(-1)).toMatchObject({ undecided: [{ place: 'day.label' }] })
  })

  test('what arrived without anybody knowing it does not have to be decided', async () => {
    const { connect, server } = startServer()
    const { type, saver, window, statuses } = connect('Inés')
    server.isDeaf = true
    type(() => labelled('room', 'A'))
    await aWhile()
    expect([statuses.at(-1), labelOf(server.form)]).toEqual(['offline', 'A'])
    server.isDeaf = false
    type(() => labelled('room', 'AB'))
    await aWhile()
    expect([window.undecided, labelOf(server.form), statuses.at(-1)]).toEqual([[], 'AB', 'saved'])
    expect(await saver.flush()).toBe(true)
  })

  test('the server is being started again', async () => {
    const { connect, server } = startServer()
    const { type, statuses } = connect('Inés')
    server.problem = 503
    type(() => titled('Dos'))
    await aWhile()
    expect(statuses.at(-1)).toBe('offline')
  })
})

describe('when it cannot be saved', () => {
  test('it says it, and tries again when somebody asks or changes something', async () => {
    const { connect, server } = startServer()
    const { type, saver, statuses, kept } = connect('Inés')
    server.problem = 500
    type(() => titled('Dos'))
    await aWhile()
    expect([statuses.at(-1), kept]).toEqual(['failed', []])
    // That somebody else has done something does not hide it.
    saver.lose(500)
    void saver.flush()
    await aWhile()
    expect(statuses).toEqual(['saving', 'failed', 'saving', 'failed'])
    server.problem = undefined
    type(() => titled('Tres'))
    await aWhile()
    expect([server.saved, statuses.at(-1)]).toEqual([['form Tres 1'], 'saved'])
  })

  test('if the session has ended, it waits for another one', async () => {
    const { connect, server } = startServer()
    const { type, saver, statuses, kept } = connect('Inés')
    server.problem = 401
    type(() => titled('Dos'))
    await aWhile()
    expect([statuses.at(-1), kept.at(-1)?.form.title]).toEqual(['signed-out', 'Dos'])
    server.problem = undefined
    await Promise.all([saver.hear(1), aWhile()])
    expect([statuses.at(-1), server.saved]).toEqual(['saved', ['form Dos 1']])
  })

  test('if it may not any more, nothing else is sent', async () => {
    const { connect, server } = startServer()
    const { type, saver, statuses } = connect('Inés')
    saver.lose(403)
    expect(statuses).toEqual(['not-allowed'])
    type(() => titled('Dos'))
    await aWhile()
    expect([server.saved, statuses]).toEqual([[], ['not-allowed']])
  })

  test('nor what was about to be', async () => {
    const { connect, server } = startServer()
    const { type, saver, statuses } = connect('Inés')
    type(() => titled('Dos'))
    server.problem = 403
    saver.lose(403)
    await aWhile()
    expect(await saver.flush()).toBe(false)
    expect(statuses).toEqual(['saving', 'not-allowed'])
  })
})
