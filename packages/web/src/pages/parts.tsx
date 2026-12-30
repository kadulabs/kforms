import type { Installation } from '@kforms/api'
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
}

/** Only decoration: what it means is always written too. */
export function Icon({ name }: { name: keyof typeof drawings }) {
  return (
    <svg className={`icon icon--${name}`} viewBox="0 0 20 20" aria-hidden="true">
      {name === 'alert' && <circle cx="10" cy="10" r="7" />}
      <path d={drawings[name]} />
    </svg>
  )
}
