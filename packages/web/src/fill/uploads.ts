import type { ArrivedFile } from '@kaduforms/api'
import {
  type AnswerProblem,
  type Form,
  fileProblem,
  mostFilesOf,
  type Question,
  questionsOf,
  type SentFile,
} from '@kaduforms/core'
import type { Refusal } from '../api.ts'
import type { Written } from './written.ts'

// The files that somebody attaches leave the browser when they are chosen, and not with the answers: by the time that they
// are sent, they are already in the server, and it is known that nothing is wrong with them.

export type FileQuestion = Extract<Question, { type: 'file' }>

/** How a file goes to the server. It fails if there is no answer. */
export type Attach = (
  question: string,
  file: File,
  watch: { onProgress: (part: number) => void; signal: AbortSignal },
) => Promise<ArrivedFile | Refusal>

export type FileProblem =
  | Pick<AnswerProblem, 'code' | 'limit'>
  | { code: 'no-room'; limit: number }
  | { code: 'cut' | 'failed' | 'busy' | 'not-scanned' | 'infected' | 'gone' | 'signed-out' | 'refused' }

export interface Upload {
  key: string
  question: string
  file: File
  /** All of it has gone when it is being checked. */
  state: 'sending' | 'checking' | 'arrived' | 'failed'
  /** What has gone, from 0 to 1. */
  progress: number
  /** The one of the server, when it has arrived. */
  id?: string
  problem?: FileProblem
}
export const isPending = ({ state }: { state: string }) => state === 'sending' || state === 'checking'

interface Now {
  uploads: readonly Upload[]
  /** The last thing that has happened, to tell it to who does not see it. */
  last?: Upload | undefined
}

export interface Uploads {
  read: () => Now
  /** What it returns stops it. */
  watch: (onChange: () => void) => () => void
  /** `room` is how many more fit in the question. */
  add: (question: FileQuestion, files: readonly File[], room: number, limit: number) => void
  tryAgain: (key: string) => void
  /** Also while it is being sent. */
  remove: (key: string) => void
  /** Nobody is waiting for them any more. */
  stop: () => void
}

/** `onArrived` receives all the ones of its question that have arrived now, in the order in which they were chosen. */
export function startUploads(
  attach: Attach,
  onArrived: (question: string, file: ArrivedFile, order: string[]) => void,
): Uploads {
  let now: Now = { uploads: [] }
  const watchers = new Set<() => void>()
  const sending = new Map<string, AbortController>()

  const set = (next: Now) => {
    now = next
    for (const each of watchers) each()
  }
  const change = (key: string, next: Partial<Upload>) => {
    const uploads = now.uploads.map((each) => (each.key === key ? { ...each, ...next } : each))
    const isNews = next.state === 'arrived' || next.state === 'failed' || next.state === 'sending'
    set({ uploads, last: isNews ? uploads.find((each) => each.key === key) : now.last })
  }

  const start = async ({ key, question, file }: Upload) => {
    const stop = new AbortController()
    sending.set(key, stop)
    const result = await attach(question, file, {
      signal: stop.signal,
      onProgress: (progress) =>
        !stop.signal.aborted && change(key, { progress, ...(progress === 1 && { state: 'checking' }) }),
    }).catch((): Refusal => ({ status: 0 }))
    // Who has taken it away does not wait for it.
    if (stop.signal.aborted) return
    sending.delete(key)
    if ('status' in result) return change(key, { state: 'failed', problem: problemOf(result) })
    change(key, { state: 'arrived', id: result.id })
    onArrived(
      question,
      result,
      now.uploads.flatMap((each) => each.id ?? []),
    )
  }

  return {
    read: () => now,
    watch(listener) {
      watchers.add(listener)
      return () => void watchers.delete(listener)
    },
    add(question, files, room, limit) {
      let left = room
      const added = files.map((file): Upload => {
        const problem: FileProblem | undefined =
          fileProblem(question, file, limit) ??
          (left > 0 ? undefined : { code: 'no-room', limit: mostFilesOf(question) })
        if (!problem) left--
        return {
          key: crypto.randomUUID(),
          question: question.id,
          file,
          progress: 0,
          ...(problem ? { state: 'failed', problem } : { state: 'sending' }),
        }
      })
      set({ uploads: [...now.uploads, ...added], last: added.at(-1) })
      for (const each of added) if (each.state === 'sending') void start(each)
    },
    tryAgain(key) {
      const upload = now.uploads.find((each) => each.key === key)
      if (!upload) return
      change(key, { state: 'sending', progress: 0 })
      void start(upload)
    },
    remove(key) {
      sending.get(key)?.abort()
      sending.delete(key)
      set({ uploads: now.uploads.filter((each) => each.key !== key), last: undefined })
    },
    stop() {
      for (const each of sending.values()) each.abort()
      sending.clear()
      set({ uploads: [] })
    },
  }
}

/** From what the server has answered. */
function problemOf({ status, error }: Refusal): FileProblem {
  if (status === 0) return { code: 'cut' }
  if (error === 'infected') return { code: 'infected' }
  if (error === 'not_scanned') return { code: 'not-scanned' }
  if (status === 401) return { code: 'signed-out' }
  // It can also be a server that is in front of this one.
  if (status === 413 || error === 'too_heavy') return { code: 'too-heavy' }
  if (status === 429) return { code: 'busy' }
  return { code: status >= 500 ? 'failed' : 'refused' }
}

/** The ones that can go well the next time, as they are. */
export const canTryAgain = ({ code }: FileProblem) => ['cut', 'failed', 'busy', 'not-scanned'].includes(code)

/** One that is in the server. If it has not been sent, until when. */
export type KeptFile = SentFile & { until?: string }

/** The ones that there are in a field. It can have something else, if its question was of another type. */
export const keptIn = (value: unknown): KeptFile[] =>
  Array.isArray(value) ? value.filter((each): each is KeptFile => typeof Object(each).id === 'string') : []

/** What is seen of each file of a question. */
export interface Attached {
  key: string
  name: string
  size: number
  state: 'kept' | 'sending' | 'checking' | 'failed'
  progress: number
  /** Only if it is in the server. */
  id?: string
  problem?: FileProblem
}

/** All the ones of a question, in the order in which they were chosen. */
export function attachedTo(
  question: string,
  written: Written,
  uploads: readonly Upload[],
  time = Date.now(),
): Attached[] {
  const own = uploads.filter((each) => each.question === question)
  const all = keptIn(written[question]).map((each): Attached => {
    const isGone = each.until !== undefined && Date.parse(each.until) <= time
    return {
      key: own.find(({ id }) => id === each.id)?.key ?? each.id,
      id: each.id,
      name: each.name,
      size: each.size,
      progress: 1,
      ...(isGone ? { state: 'failed', problem: { code: 'gone' } } : { state: 'kept' }),
    }
  })
  const before = all.filter(({ key, id }) => key === id)
  const now = own.flatMap(({ key, file, state, progress, problem }): Attached[] => {
    // One that has arrived is in the answers, or somebody has taken it away.
    if (state === 'arrived') return all.filter((each) => each.key === key)
    return [
      {
        key,
        name: file.name,
        size: file.size,
        state,
        progress,
        ...(state === 'failed' && problem && { problem }),
      },
    ]
  })
  return [...before, ...now]
}

/**
 * The answers, as if the files that are on their way were already there: who is waiting for them can go on. With one that has
 * failed, the question is wrong.
 */
export function withUploads(form: Form, written: Written, uploads: readonly Upload[] = []): Written {
  const values = questionsOf(form.pages)
    .filter(({ type }) => type === 'file')
    .map(({ id }) => [id, attachedTo(id, written, uploads)] as const)
    .filter(([, files]) => files.length > 0)
    .map(([id, files]) => [
      id,
      files.map(({ key, id: own, name, size, state }) =>
        state === 'failed' ? { id: key } : { id: own ?? key, name, size },
      ),
    ])
  const others = questionsOf(form.pages).filter(
    ({ id, type }) => type !== 'file' && Object.hasOwn(written, id),
  )
  return Object.fromEntries([...others.map(({ id }) => [id, written[id]]), ...values])
}

/** With one more, in its place. */
export function withFile(written: Written, question: string, file: ArrivedFile, order: string[]): Written {
  const files = [...keptIn(written[question]), file]
  return { ...written, [question]: files.toSorted((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) }
}

/** The server says that it does not have some of them, and not which ones: they have to be attached again. */
export const withoutFiles = (form: Form, written: Written): Written => ({
  ...written,
  ...Object.fromEntries(
    questionsOf(form.pages)
      .filter(({ id, type }) => type === 'file' && keptIn(written[id]).length > 0)
      .map(({ id }) => [
        id,
        keptIn(written[id]).map((file) =>
          file.until ? { ...file, until: new Date(0).toISOString() } : file,
        ),
      ]),
  ),
})
