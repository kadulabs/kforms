import { useEffect, useRef } from 'react'
import { downloadAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import type { View } from './view.ts'

const text = messages.submissions
const formats = ['xlsx', 'csv', 'json'] as const

interface Props {
  slug: string
  view: View
  found: number
}

/** What is being seen, in a file: all the pages, and in the same order. */
export function DownloadMenu({ slug, view, found }: Props) {
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const close = () => menu.current?.removeAttribute('open')
    const pressOutside = ({ target }: Event) => {
      if (!menu.current?.contains(target as Node)) close()
    }
    const escape = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape' || !menu.current?.open) return
      close()
      menu.current.querySelector('summary')?.focus()
    }
    document.addEventListener('pointerdown', pressOutside)
    document.addEventListener('focusin', pressOutside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', pressOutside)
      document.removeEventListener('focusin', pressOutside)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  if (found === 0) return null
  return (
    <details className="menu" ref={menu}>
      <summary className="button">
        {text.download}
        <Icon name="menu" />
      </summary>
      <div className="menu__panel">
        <p className="menu__note">{view.search ? text.downloadFound(found) : text.downloadAll(found)}</p>
        <ul>
          {formats.map((format) => (
            <li key={format}>
              <a
                className="menu__item"
                href={downloadAddress(slug, format, view)}
                download
                onClick={() => menu.current?.removeAttribute('open')}
              >
                {text.formats[format]}
                <span>.{format}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  )
}
