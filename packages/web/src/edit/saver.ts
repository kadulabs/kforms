import type { Draft, SavedDraft } from '@kforms/api'
import type { Form } from '@kforms/core'

export type SaveStatus =
  | { kind: 'saved' | 'saving' | 'failed' | 'signed-out' }
  /** It has been changed in another window. Nothing is saved until one of the two is chosen. */
  | { kind: 'conflict'; last: Draft }

interface Connection {
  /** What has been saved, or the status of what is wrong. It fails if there is no answer. */
  save: (address: string, form: Form, revision: number) => Promise<SavedDraft | number>
  readLast: (address: string) => Promise<Draft>
  onStatus: (status: SaveStatus) => void
}

/** After the last change, in milliseconds. */
const wait = 1000

/** It saves what is changed, without anybody asking for it. Only one request at the same time. */
export function createSaver(
  start: Pick<Draft, 'form' | 'revision'> & { address: string },
  { save, readLast, onStatus }: Connection,
) {
  /** What the server has. */
  let { form: kept, revision, address } = start
  let current = kept
  let conflict: Draft | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined

  const isSaved = () => current === kept

  const saveOnce = async (): Promise<SaveStatus['kind']> => {
    const sent = current
    try {
      const result = await save(address, sent, revision)
      if (typeof result === 'object') {
        kept = sent
        revision = result.revision
        return 'saved'
      }
      if (result === 401) return 'signed-out'
      if (result !== 409) return 'failed'
      conflict = await readLast(address)
      return 'conflict'
    } catch {
      return 'failed'
    }
  }
  const saveAll = async () => {
    onStatus({ kind: 'saving' })
    let kind: SaveStatus['kind'] = 'saved'
    while (kind === 'saved' && !isSaved()) kind = await saveOnce()
    onStatus(kind === 'conflict' ? { kind, last: conflict! } : { kind })
  }

  /** Now. It returns whether everything is saved. */
  const flush = async (): Promise<boolean> => {
    clearTimeout(timer)
    if (!conflict && !isSaved()) {
      running ??= saveAll().finally(() => (running = undefined))
      await running
    }
    return isSaved()
  }

  return {
    flush,
    change(form: Form) {
      if (form === current) return
      current = form
      clearTimeout(timer)
      if (conflict || running) return
      onStatus({ kind: isSaved() ? 'saved' : 'saving' })
      if (!isSaved()) timer = setTimeout(() => void flush(), wait)
    },
    /** The form has another address now. */
    moveTo(next: string) {
      address = next
    },
    /** What there is in this window, over the other one. */
    keepMine() {
      if (!conflict) return
      kept = conflict.form
      revision = conflict.revision
      conflict = undefined
      void flush()
    },
    /** It returns the other one, that is already saved. */
    takeTheirs(): Form {
      kept = conflict!.form
      current = kept
      revision = conflict!.revision
      conflict = undefined
      onStatus({ kind: 'saved' })
      return kept
    },
  }
}
export type Saver = ReturnType<typeof createSaver>
