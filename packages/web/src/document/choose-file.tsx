import { type ReactNode, useEffect, useEffectEvent, useState } from 'react'
import { Icon } from '../pages/parts.tsx'

interface StateProps {
  name: string
  isWrong?: boolean
  action?: { label: string; onClick: () => void }
  children: ReactNode
}

/** A file that somebody has chosen, and how it goes. */
export const FileState = ({ name, isWrong, action, children }: StateProps) => (
  <div className={`file${isWrong ? ' file--wrong' : ''}`}>
    <Icon name={isWrong ? 'alert' : 'sheet'} />
    <span className="file__name">{name}</span>
    <span className="file__state">{children}</span>
    {action && (
      <span className="file__actions">
        <button type="button" className="link-button" onClick={action.onClick}>
          {action.label}
        </button>
      </span>
    )}
  </div>
)

/** A file that is dropped anywhere in the page. It returns whether there is one over it. */
export function useDropped(onDrop: (file: File) => void): boolean {
  const [isOver, setIsOver] = useState(false)
  const drop = useEffectEvent(onDrop)
  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      setIsOver(true)
    }
    const leave = ({ relatedTarget }: DragEvent) => relatedTarget ?? setIsOver(false)
    const dropped = (event: DragEvent) => {
      const file = event.dataTransfer?.files[0]
      setIsOver(false)
      // The field of the definitions takes its own ones.
      if (!file || event.defaultPrevented || event.target instanceof HTMLInputElement) return
      event.preventDefault()
      drop(file)
    }
    addEventListener('dragover', over)
    addEventListener('dragleave', leave)
    addEventListener('drop', dropped)
    return () => {
      removeEventListener('dragover', over)
      removeEventListener('dragleave', leave)
      removeEventListener('drop', dropped)
    }
  }, [])
  return isOver
}
