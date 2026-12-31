import type { Installation } from '@kforms/api'
import type { ReactNode } from 'react'
import { useRouteLoaderData } from 'react-router'
import { messages } from '../messages.ts'

/** The name of the university. */
export const useInstitution = () => (useRouteLoaderData('installation') as Installation).institution

export function Footer() {
  return (
    <footer className="site-footer">
      <p>{messages.madeWith}</p>
    </footer>
  )
}

const drawings = {
  list: 'M7.5 5.5h8.5M7.5 10h8.5M7.5 14.5h8.5M4 5.5h.01M4 10h.01M4 14.5h.01',
  check: 'm4.5 10.5 3.5 3.5 7.5-8',
  saved:
    'M6.5 15.5a3.75 3.75 0 0 1-.6-7.45 4.5 4.5 0 0 1 8.7 1.1 3.2 3.2 0 0 1-.6 6.35zM8 11.5l1.5 1.5 2.75-3',
  alert: 'M10 6.5v4M10 13.4v.1',
  left: 'M15.5 10h-11M9 5.5 4.5 10 9 14.5',
  right: 'M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5',
  back: 'M12 5 7 10l5 5',
  open: 'M8.5 5H5v10h10v-3.5M11.5 4.5h4v4M15.5 4.5 9.5 10.5',
  menu: 'm6 8 4 4 4-4',
  down: 'M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5',
  search: 'M14 9A5 5 0 1 1 4 9a5 5 0 0 1 10 0m-1 4 3.5 3.5',
  inbox: 'M4 11.5 6 5h8l2 6.5V15H4zM4 11.5h3.5l1 1.75h3l1-1.75H16',
  copy: 'M9 7.5h5.5A1.5 1.5 0 0 1 16 9v5.5a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 9 7.5M12.5 7.5V4H4v8.5h3.5',
  print: 'M6.5 8V4h7v4M6.5 13.5H4V8h12v5.5h-2.5M6.5 11.5h7V16h-7z',
}

type IconName = keyof typeof drawings

/** Only decoration: what it means is always written too. */
export function Icon({ name }: { name: IconName }) {
  return (
    <svg className={`icon icon--${name}`} viewBox="0 0 20 20" aria-hidden="true">
      {name === 'alert' && <circle cx="10" cy="10" r="7" />}
      <path d={drawings[name]} />
    </svg>
  )
}

interface MessageProps {
  title: string
  detail: string
  /** What can be done about it. */
  children: ReactNode
}

/** A page that only says something. */
export function MessagePage({ title, detail, children }: MessageProps) {
  return (
    <main className="page">
      <title>{`${title} · ${useInstitution()}`}</title>
      <div className="block block--fit">
        <div className="message">
          <h1 className="message__title">{title}</h1>
          <p className="message__text">{detail}</p>
          {children}
        </div>
      </div>
    </main>
  )
}

/** The same, for a list with nothing in it. */
export function EmptyMessage({ icon, title, detail, children }: Partial<MessageProps> & { icon: IconName }) {
  return (
    <div className="empty">
      <div className="message">
        <span className="empty__icon">
          <Icon name={icon} />
        </span>
        <h2 className="message__title">{title}</h2>
        <p className="message__text">{detail}</p>
        {children}
      </div>
    </div>
  )
}
