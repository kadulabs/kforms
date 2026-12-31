import { type ReactNode, useEffect, useRef, useState } from 'react'

interface Props {
  className?: string
  /** What is in the button that opens it. */
  summary: ReactNode
  /** What it looks like. */
  look?: 'button' | 'link-button'
  /** To close it, once something is chosen. */
  children: (close: () => void) => ReactNode
}

/** A button that opens a few things to choose from. It closes when somebody goes to another place, or presses Escape. */
export function Menu({ className = '', summary, look, children }: Props) {
  const menu = useRef<HTMLDetailsElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    panel.current?.scrollIntoView({ block: 'nearest' })
    const goOutside = ({ target }: Event) => {
      if (!menu.current?.contains(target as Node)) setIsOpen(false)
    }
    const escape = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return
      setIsOpen(false)
      menu.current?.querySelector('summary')?.focus()
    }
    document.addEventListener('pointerdown', goOutside)
    document.addEventListener('focusin', goOutside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', goOutside)
      document.removeEventListener('focusin', goOutside)
      document.removeEventListener('keydown', escape)
    }
  }, [isOpen])
  return (
    <details
      className={`menu ${className}`}
      ref={menu}
      open={isOpen}
      onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}
    >
      <summary className={look}>{summary}</summary>
      <div className="menu__panel" ref={panel}>
        {children(() => setIsOpen(false))}
      </div>
    </details>
  )
}
