import type { FormSettings } from '@kforms/api'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useRevalidator } from 'react-router'
import { changeSettings, statusOf } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

type Status = 'saving' | 'saved' | 'failed'

/** The changes of a group of settings, one after another, and whether the last one is kept. */
export function useSettings() {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [status, setStatus] = useState<Status>()
  const last = useRef<Promise<unknown>>(Promise.resolve())
  const change = async (settings: FormSettings) => {
    try {
      await changeSettings(slug, settings)
      await revalidate()
      setStatus('saved')
    } catch (error) {
      const isRefused = statusOf(error) === 422
      setStatus(isRefused ? undefined : 'failed')
      return isRefused
    }
    return false
  }
  /** It returns whether it cannot be as it is asked for: what is wrong is said beside it. */
  const set = (settings: FormSettings): Promise<boolean> => {
    setStatus('saving')
    const changed = last.current.then(() => change(settings))
    last.current = changed
    return changed
  }
  return { status, set }
}

/** What is written is kept a moment after the last letter, or when its field is left. */
export function useWhenWritten(set: (settings: FormSettings) => unknown) {
  const waiting = useRef<{ settings: FormSettings; timer: number }>(undefined)
  const keep = () => {
    if (!waiting.current) return
    const { settings, timer } = waiting.current
    clearTimeout(timer)
    waiting.current = undefined
    set(settings)
  }
  const forget = () => {
    clearTimeout(waiting.current?.timer)
    waiting.current = undefined
  }
  const write = (settings: FormSettings) => {
    forget()
    waiting.current = { settings, timer: window.setTimeout(keep, 1000) }
  }
  const keepLast = useRef(keep)
  useEffect(() => {
    keepLast.current = keep
  })
  // With the page, its fields go without having been left.
  useEffect(() => () => keepLast.current(), [])
  return { write, keep, forget }
}

interface GroupProps {
  id: string
  title: string
  status: Status | undefined
  children: ReactNode
  /** What goes under it, from side to side. */
  after?: ReactNode
}

export function Group({ id, title, status, children, after }: GroupProps) {
  return (
    <section className="block" aria-labelledby={id}>
      <div className="block__bar">
        <h3 className="block__title" id={id}>
          {title}
        </h3>
        <p className={`save-state save-state--${status ?? 'saved'}`} role="status">
          {(status === 'saving' || status === 'saved') && (
            <>
              <Icon name="saved" />
              {messages.edit[status]}
            </>
          )}
        </p>
      </div>
      <div className="props">
        {children}
        <div role="alert">
          {status === 'failed' && <p className="notice notice--problem">{messages.settings.failed}</p>}
        </div>
      </div>
      {after}
    </section>
  )
}
