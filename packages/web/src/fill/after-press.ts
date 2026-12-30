import { useEffect, useRef } from 'react'

/**
 * To leave a field with the mouse is to press something else. If the page moves before the button of the mouse is up, what
 * is under it is no longer the same, and the browser forgets the click. This waits until it ends.
 */
export function useAfterPress(): (run: () => void) => void {
  const isPressed = useRef(false)
  useEffect(() => {
    const press = () => void (isPressed.current = true)
    const release = () => void (isPressed.current = false)
    addEventListener('pointerdown', press)
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
    return () => {
      removeEventListener('pointerdown', press)
      removeEventListener('pointerup', release)
      removeEventListener('pointercancel', release)
    }
  }, [])
  return (run) => {
    // The click comes after `pointerup`, before anything that waits.
    const later = () => void setTimeout(run)
    if (isPressed.current) addEventListener('pointerup', later, { once: true })
    else later()
  }
}
