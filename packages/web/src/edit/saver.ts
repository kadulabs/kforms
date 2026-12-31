import type { Draft, DraftAuthor, SavedDraft } from '@kaduforms/api'
import {
  type Clash,
  type Form,
  isSame,
  merge,
  type Merged,
  partOfPlace,
  stillClashing,
  withTheirs,
} from '@kaduforms/core'
import { hasField } from './text-places.ts'

export type SaveStatus =
  | { kind: 'saved' | 'saving' | 'failed' | 'signed-out' }
  /** What is changed is kept in this browser until there is a connection. */
  | { kind: 'offline'; since: Date }
  /** Who is changing it cannot any more, or there is no such form. */
  | { kind: 'not-allowed'; saved: Form }

/** A text that somebody else has also changed. Until one of the two is chosen, the server has the other one. */
export interface Undecided extends Clash {
  /** The name of who did it. Nothing if it is the same person, in another window. */
  by?: string | undefined
  wasOffline: boolean
}

/** What other people have done, that is already together with what there is in this window. */
export interface Arrival {
  /** What there was here, and what there is now. */
  from: Form
  form: Form
  /** What the server had the last time, and what it has now. */
  before: Form
  now: Form
  changes: Merged['changes']
  /** Who has changed each part of it, without who looks. */
  authors: DraftAuthor[]
  /** How many texts have to be decided because of this. */
  clashes: number
  wasOffline: boolean
}

/** What has not arrived to the server, to go on with it another day. */
export interface Unsaved {
  /** What the server had. */
  base: Form
  revision: number
  form: Form
  undecided: Undecided[]
  /** What was sent, if it is not known whether it arrived. */
  sent?: Form | undefined
}

interface Connection {
  /** What has been saved, or the status of what is wrong. It fails if there is no answer. */
  save: (address: string, form: Form, revision: number) => Promise<SavedDraft | number>
  readLast: (address: string) => Promise<Draft | number>
  /** In the browser. Nothing, when all of it is in the server. */
  keep: (unsaved: Unsaved | undefined) => void
}

interface Listener {
  onStatus: (status: SaveStatus) => void
  onUndecided: (undecided: Undecided[]) => void
  onArrival: (arrival: Arrival) => void
}

/** After the last change, in milliseconds. */
const wait = 1000

/** There is nobody at the other side: the server is being started again, or what there is before it does not find it. */
const isOut = (status: number) => status >= 502 && status <= 504
const kindOf = (status: number): SaveStatus['kind'] => {
  if (status === 401) return 'signed-out'
  if (status === 403 || status === 404) return 'not-allowed'
  return isOut(status) ? 'offline' : 'failed'
}

/** The ones that somebody can still decide. */
const stillThere = <Each extends Clash>(form: Form, clashes: Each[]): Each[] =>
  stillClashing(form, clashes).filter(({ place }) => hasField(form, place))

type LastDraft = Pick<Draft, 'form' | 'revision' | 'authors'>

/**
 * It saves what is changed, without anybody asking for it, and puts it together with what others change at the same time. Only
 * one request at the same time. With something `unsaved` from another day, it starts from there.
 */
export function createSaver(
  start: LastDraft & { address: string; unsaved?: Unsaved | undefined },
  { save, readLast, keep }: Connection,
) {
  const { unsaved } = start
  let { address } = start
  /** What the server has, as far as it is known. */
  let { base: kept, revision } = unsaved ?? { base: start.form, revision: start.revision }
  /** What there is in this window. */
  let current = unsaved?.form ?? kept
  let undecided = unsaved?.undecided ?? []
  /** What was sent without an answer: it could have arrived. */
  let sent = unsaved?.sent
  let isKept = Boolean(unsaved)
  let status: SaveStatus = { kind: 'saved' }
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined
  let listener: Listener | undefined

  const setStatus = (next: SaveStatus) => {
    if (next.kind === status.kind) return
    status = next
    listener?.onStatus(next)
  }
  const setUndecided = (next: Undecided[]) => {
    const isOther = next.length !== undecided.length || next.some((each, index) => each !== undecided[index])
    if (!isOther) return
    undecided = next
    listener?.onUndecided(next)
  }

  let settled = { current, undecided, form: withTheirs(current, undecided) }
  /** What everybody has: of what is not decided, what the other one wrote. */
  const toSave = () => {
    if (settled.current !== current || settled.undecided !== undecided)
      settled = { current, undecided, form: withTheirs(current, undecided) }
    return settled.form
  }
  const isSaved = () => isSame(toSave(), kept)
  const isWaiting = () => status.kind === 'offline' || status.kind === 'signed-out'

  const keepInBrowser = () => {
    const isNeeded = undecided.length > 0 || (isWaiting() && !isSaved())
    if (!isNeeded && !isKept) return
    keep(isNeeded ? { base: kept, revision, form: current, undecided, sent } : undefined)
    isKept = isNeeded
  }

  /** What there is in the server now, with what there is here. */
  const receive = (last: LastDraft, wasOffline: boolean): Arrival => {
    const news = last.authors.filter((author) => author.revision > revision)
    // It was accepted, so it is the one after the one that there was.
    const hasArrived = sent && news.some((author) => author.isYou && author.revision === revision + 1)
    const before = hasArrived ? sent! : kept
    const merged = merge(before, current, last.form)
    const form = isSame(merged.form, current) ? current : merged.form
    const theirs = news.filter(({ isYou }) => !isYou)
    const found = stillThere(form, merged.clashes).map((clash): Undecided => {
      const part = partOfPlace(clash.place)
      const isThere = theirs.find((author) => author.part === (part ?? '/card')) ?? theirs[0]
      return { ...clash, by: isThere?.name, wasOffline }
    })
    const from = current
    const places = new Set(found.map(({ place }) => place))
    current = form
    kept = last.form
    revision = last.revision
    sent = undefined
    setUndecided([...undecided.filter(({ place }) => !places.has(place)), ...found])
    const { changes } = merged
    return {
      from,
      form,
      before,
      now: last.form,
      changes,
      authors: theirs,
      clashes: found.length,
      wasOffline,
    }
  }

  const work = async (hasNews: boolean): Promise<SaveStatus['kind']> => {
    const wasOffline = isWaiting()
    let hasToRead = hasNews || wasOffline || sent !== undefined
    let isRefused = false
    try {
      for (;;) {
        if (hasToRead) {
          const last = await readLast(address)
          if (typeof last === 'number') return kindOf(last)
          const hasChanged = last.revision !== revision
          if (isRefused && !hasChanged) return 'failed'
          if (hasChanged || wasOffline) {
            const arrival = receive(last, wasOffline)
            if (arrival.form !== arrival.from || wasOffline) listener?.onArrival(arrival)
          } else sent = undefined
          hasToRead = false
        }
        if (isSaved()) return 'saved'
        if (!wasOffline) setStatus({ kind: 'saving' })
        const next = toSave()
        sent = next
        const result = await save(address, next, revision)
        // There is an answer: it is known whether it has arrived.
        sent = undefined
        if (typeof result === 'object') {
          kept = next
          revision = result.revision
        } else if (result === 409) {
          hasToRead = true
          isRefused = true
        } else return kindOf(result)
      }
    } catch {
      return 'offline'
    }
  }
  const stop = (kind: SaveStatus['kind']) => {
    setStatus(
      kind === 'offline'
        ? { kind, since: new Date() }
        : kind === 'not-allowed'
          ? { kind, saved: kept }
          : { kind },
    )
    keepInBrowser()
  }
  const run = async (hasNews = false) => {
    clearTimeout(timer)
    // It is over: nobody asks again.
    if (status.kind === 'not-allowed') return
    running ??= work(hasNews)
      .then(stop)
      .finally(() => (running = undefined))
    await running
  }

  /** Now. It returns whether everything is saved. */
  const flush = async (): Promise<boolean> => {
    if (!isSaved() || running) await run()
    return isSaved()
  }
  const change = (form: Form) => {
    if (form !== current) {
      current = form
      setUndecided(stillThere(form, undecided))
    }
    clearTimeout(timer)
    if (running || status.kind === 'not-allowed') return
    if (isWaiting()) keepInBrowser()
    else setStatus({ kind: isSaved() ? 'saved' : 'saving' })
    if (!isSaved()) timer = setTimeout(() => void flush(), wait)
  }

  /** What there was from another day, already with what the server has now. */
  const resumed = unsaved && receive(start, true)

  return {
    flush,
    change,
    /** What the editor starts with. */
    first: { form: current, undecided, ...(resumed && { arrival: resumed }) },
    /** Only one. It returns how to stop. */
    listen(next: Listener) {
      listener = next
      keepInBrowser()
      // What was found when it started has to be saved too.
      if (!isSaved()) timer = setTimeout(() => void flush())
      return () => {
        listener = undefined
        clearTimeout(timer)
      }
    },
    /** The form has another address now. */
    moveTo(next: string) {
      address = next
    },
    /** One of the two texts has been chosen, and the form has it. */
    decide(place: string) {
      setUndecided(undecided.filter((each) => each.place !== place))
      keepInBrowser()
      change(current)
    },
    /** The server has answered something else, and it says which revision it has. */
    async hear(last: number) {
      // While something is being saved, the new one can be ours.
      if (!running && (last > revision || isWaiting())) await run(last > revision)
    },
    /** The server does not answer, or it does not let this person go on. */
    lose(answer?: number) {
      const kind = answer === undefined ? 'offline' : kindOf(answer)
      if (!running && !isWaiting() && kind !== 'failed') stop(kind)
    },
  }
}
export type Saver = ReturnType<typeof createSaver>
