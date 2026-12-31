import { type ReactNode, useEffect, useRef, useState } from 'react'
import { messages } from '../messages.ts'
import { useKeys } from './keys.ts'

const text = messages.present

interface ButtonProps {
  /** The one that does the same. */
  shortcut: 'ArrowDown' | 'ArrowUp'
  onPress: () => void
  children: string
}

export const MoreButton = ({ shortcut, onPress, children }: ButtonProps) => (
  <button type="button" className="show__control" aria-keyshortcuts={shortcut} onClick={onPress}>
    {children}
    <kbd className="keycap" aria-hidden="true">
      {shortcut === 'ArrowDown' ? '↓' : '↑'}
    </kbd>
  </button>
)

/** Sizes are rounded. */
const almost = 2
const isEnd = ({ scrollTop, clientHeight, scrollHeight }: HTMLElement) =>
  scrollTop + clientHeight >= scrollHeight - almost

interface ScrolledProps {
  className: string
  children: ReactNode
}

/** What may not fit in the screen. Then there is a way to see the rest, from the computer and with a key. */
export function Scrolled({ className, children }: ScrolledProps) {
  const box = useRef<HTMLDivElement>(null)
  const [isLong, setIsLong] = useState(false)
  const [isAtEnd, setIsAtEnd] = useState(false)
  useEffect(() => {
    const seen = box.current!
    const observer = new ResizeObserver(() => {
      setIsLong(seen.scrollHeight > seen.clientHeight + almost)
      setIsAtEnd(isEnd(seen))
    })
    observer.observe(seen)
    for (const child of seen.children) observer.observe(child)
    return () => observer.disconnect()
  }, [])
  const move = (screens: number) => () => box.current!.scrollBy({ top: box.current!.clientHeight * screens })
  const goOn = isAtEnd ? () => box.current!.scrollTo({ top: 0 }) : move(0.8)
  useKeys(isLong ? { ArrowDown: goOn, ArrowUp: move(-0.8) } : {})
  return (
    <>
      <div
        ref={box}
        className={className}
        onScroll={({ currentTarget }) => setIsAtEnd(isEnd(currentTarget))}
        {...(isLong && { tabIndex: 0, role: 'region', 'aria-label': text.results })}
      >
        {children}
      </div>
      {isLong && (
        <p className="show__more">
          <MoreButton shortcut="ArrowDown" onPress={goOn}>
            {isAtEnd ? text.toTop : text.more}
          </MoreButton>
        </p>
      )}
    </>
  )
}
