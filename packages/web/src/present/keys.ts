import { useEffect, useRef } from 'react'

export type Keys = Record<string, (() => void) | undefined>

/** The ones that write something, so that who speaks to the computer could press them without wanting to: they can be turned off. */
export const isLetter = (key: string): boolean => key.length === 1

const names: Record<string, string> = {
  ' ': 'ArrowRight',
  // What the remote controls of the presentations send.
  PageDown: 'ArrowRight',
  PageUp: 'ArrowLeft',
}

/** What each key does in the whole page, while who calls it is there. The letters, in capitals or not. */
export function useKeys(keys: Keys, hasLetters = true): void {
  const now = useRef({ keys, hasLetters })
  useEffect(() => {
    now.current = { keys, hasLetters }
  })
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const { key, target } = event
      if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return
      // What is open over the page has its own ones.
      if (document.querySelector('dialog[open]')) return
      // The space presses the button that has the focus.
      if (key === ' ' && (target as Element).closest('button, a, input')) return
      if (isLetter(key) && !now.current.hasLetters) return
      const act = now.current.keys[names[key] ?? (isLetter(key) ? key.toUpperCase() : key)]
      if (!act) return
      event.preventDefault()
      act()
    }
    document.addEventListener('keydown', press)
    return () => document.removeEventListener('keydown', press)
  }, [])
}
