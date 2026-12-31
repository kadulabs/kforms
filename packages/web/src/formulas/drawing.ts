import { useSyncExternalStore } from 'react'
import type * as draw from './draw.ts'

// Most forms have no formulas, and what draws them is big: it is asked for with the first one, and all of them are drawn at once.

type Drawing = typeof draw

let drawing: Drawing | undefined
let coming: Promise<Drawing | undefined> | undefined
const watchers = new Set<() => void>()

/** Nothing if it could not arrive: how a formula is read is still there, and it says the same. */
export const loadDrawing = (): Promise<Drawing | undefined> => (coming ??= load())

async function load() {
  try {
    drawing = await import('./draw.ts')
    for (const watcher of watchers) watcher()
  } catch {
    coming = undefined
  }
  return drawing
}

function watch(watcher: () => void) {
  void loadDrawing()
  watchers.add(watcher)
  return () => {
    watchers.delete(watcher)
  }
}

/** Nothing until it arrives. */
export const useDrawing = (): Drawing | undefined => useSyncExternalStore(watch, () => drawing)

/** Out of what is painted by React. */
export async function withDrawing(then: (ready: Drawing) => void): Promise<void> {
  const ready = drawing ?? (await loadDrawing())
  if (ready) then(ready)
}
