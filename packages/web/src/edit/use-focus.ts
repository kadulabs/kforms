import { useLayoutEffect, useRef } from 'react'

/** Something is going to take the place of what has the focus. It goes to it as soon as it is there. */
export function useFocus() {
  const next = useRef<string>(undefined)
  useLayoutEffect(() => {
    const target = next.current && document.getElementById(next.current)
    if (!target) return
    next.current = undefined
    target.focus()
  })
  /** With `from`, only if the focus is still there, or nowhere: meanwhile somebody can be writing in another field. */
  return (id: string, from?: string) => {
    const { activeElement } = document
    if (!from || !activeElement || activeElement === document.body || activeElement.id === from)
      next.current = id
  }
}
