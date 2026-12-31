import { useSyncExternalStore } from 'react'
import { keptAs } from '../fill/kept.ts'

// Whether this browser covers the scores of a table, because somebody else can be looking at the screen.

const covered = keptAs('covered')
const place = 'scores'
const watchers = new Set<() => void>()

const areCovered = () => covered.find(place) === 'yes'

export function coverScores(isCovered = true): void {
  if (isCovered) covered.keep(place, 'yes')
  else covered.forget(place)
  for (const each of watchers) each()
}

/** Another tab can also say it: the one that is presenting, for example. */
const watch = (watcher: () => void) => {
  watchers.add(watcher)
  addEventListener('storage', watcher)
  return () => {
    watchers.delete(watcher)
    removeEventListener('storage', watcher)
  }
}

export const useCovered = (): boolean => useSyncExternalStore(watch, areCovered)
