import type { Installation } from '@kaduforms/api'
import type { ReactNode } from 'react'
import { useRouteLoaderData } from 'react-router'
import { useWords } from '../words/reading-in.tsx'

export const useInstallation = () => useRouteLoaderData('installation') as Installation

/** The name of the university. */
export const useInstitution = () => useInstallation().institution

/** Who the university is: its logo, its name or both. It goes inside something with the class `identity`. */
export function Identity() {
  const { institution, logo } = useInstallation()
  if (!logo) return institution
  const { address, ratio, hasName, isOnDark } = logo
  return (
    <>
      <img
        className={`identity__logo${isOnDark ? ' identity__logo--on-dark' : ''}${hasName ? ' identity__logo--alone' : ''}`}
        src={address}
        alt={hasName ? institution : ''}
        // Its room is there before it arrives.
        width={Math.round(ratio * 100)}
        height={100}
      />
      {!hasName && <span className="identity__name">{institution}</span>}
    </>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <p>{useWords().madeWith}</p>
      <FootLinks />
    </footer>
  )
}

const links = ['privacy', 'accessibility', 'legal'] as const

/** The pages of the university that have to be in all of them. */
export function FootLinks() {
  // Where the page says that it could not be loaded, nothing is known of the university.
  const pages = (useInstallation() as Installation | undefined)?.links ?? {}
  const { links: names } = useWords()
  const there = links.filter((name) => pages[name])
  if (there.length === 0) return null
  return (
    <ul className="site-footer__links">
      {there.map((name) => (
        <li key={name}>
          <OutsideLink href={pages[name]!}>{names[name]}</OutsideLink>
        </li>
      ))}
    </ul>
  )
}

interface OutsideLinkProps {
  href: string
  /** What is read in a sheet, where it cannot be pressed. */
  onPaper?: string
  children: ReactNode
}
/** In another tab: here there can be something half written. */
export const OutsideLink = ({ href, onPaper, children }: OutsideLinkProps) => (
  <a href={href} target="_blank" rel="noreferrer" data-address={onPaper}>
    {children} <span className="visually-hidden">({useWords().embedded.newTab})</span>
  </a>
)

const clock = (
  <>
    <circle cx="10" cy="10" r="6.5" />
    <path d="M10 6.5V10l2.5 1.5" />
  </>
)
const star =
  'M10 3.35 11.91 7.97 16.9 8.36 13.09 11.6 14.26 16.47 10 13.85 5.74 16.47 6.91 11.6 3.1 8.36 8.09 7.97z'
const drawings = {
  offline: 'M6.5 15.5a3.75 3.75 0 0 1-.6-7.45M8 5.6a4.5 4.5 0 0 1 6.6 3.55 3.2 3.2 0 0 1 1 5.6M4 4l12 12',
  clash: 'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M10 6.5v4M10 13.4v.1',
  plus: 'M10 4.5v11M4.5 10h11',
  up: 'M10 15.5v-11M5.5 9 10 4.5 14.5 9',
  undo: 'M7 4.5 3.5 8 7 11.5M3.5 8H12a4 4 0 0 1 0 8H8.5',
  redo: 'M13 4.5 16.5 8 13 11.5M16.5 8H8a4 4 0 0 0 0 8h3.5',
  remove: 'M4.5 6h11M8 6V4h4v2M6 6l.6 10h6.8L14 6M8.75 9v4M11.25 9v4',
  form: 'M5.5 3.5h9v13h-9zM8 7h4M8 10h4M8 13h2',
  collection: 'M3.25 15.25v-10h4.5l1.5 1.75h7.5v8.25z',
  several: 'M3.5 5.5 5 7l2.5-3M3.5 13 5 14.5l2.5-3M10.5 5.75h6M10.5 13.25h6',
  look: (
    <>
      <path d="M10 3.25a6.75 6.75 0 1 0 0 13.5c1.25 0 1.7-.85 1.35-1.75-.45-1.2.3-2.15 1.55-2.15h1.6a2.25 2.25 0 0 0 2.25-2.25C16.75 6.4 13.75 3.25 10 3.25z" />
      <path
        className="icon__fill"
        d="M6 10.25a1 1 0 1 1 2 0 1 1 0 0 1-2 0M7.75 6.75a1 1 0 1 1 2 0 1 1 0 0 1-2 0M11.75 6.9a1 1 0 1 1 2 0 1 1 0 0 1-2 0"
      />
    </>
  ),
  languages: (
    <>
      <circle cx="10" cy="10" r="6.75" />
      <path d="M3.25 10h13.5M10 3.25c2.1 1.9 3.1 4.1 3.1 6.75S12.1 14.85 10 16.75C7.9 14.85 6.9 12.65 6.9 10S7.9 5.15 10 3.25z" />
    </>
  ),
  changed:
    'M4.25 8.25A6 6 0 0 1 15.4 7M15.75 3.75V7.25h-3.5M15.75 11.75A6 6 0 0 1 4.6 13M4.25 16.25v-3.5h3.5',
  block: 'M4.5 4.5h11a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1M3.5 8h13',
  calculation:
    'M6 3.5h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1M7.75 6.5h4.5M7.75 10h.5M11.75 10h.5M7.75 13.25h.5M11.75 13.25h.5',
  text: 'M4 6h12M4 10h12M4 14h7',
  number: 'M8 4 6.5 16M13.5 4 12 16M4.5 8h12M3.5 12h12',
  date: 'M5 5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M4 8.5h12M7 3.5V6M13 3.5V6',
  email: 'M4.5 5h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M4 6l6 5 6-5',
  identity: (
    <>
      <path d="M4 4.5h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1M11.5 8.5h3M11.5 11.5h3M4.9 13c.2-1.3 1.1-2 2.35-2s2.15.7 2.35 2" />
      <circle cx="7.25" cy="8.4" r="1.35" />
    </>
  ),
  postcode: (
    <>
      <path d="M10 17c3.4-3.6 5-6.2 5-8.5a5 5 0 0 0-10 0c0 2.3 1.6 4.9 5 8.5z" />
      <circle cx="10" cy="8.5" r="1.75" />
    </>
  ),
  iban: 'M3.5 8 10 4l6.5 4zM5.5 8v6M8.5 8v6M11.5 8v6M14.5 8v6M3.5 16h13',
  'mail-off':
    'M7.5 5h8a1 1 0 0 1 1 1v8M14.5 15h-10a1 1 0 0 1-1-1V6a1 1 0 0 1 .6-.9M8.5 9.2 10 10.5l5.75-4.4M3.5 3.5l13 13',
  /** To remind something. */
  bell: 'M10 3.5a4.25 4.25 0 0 0-4.25 4.25c0 3.5-1.75 4.75-1.75 6h12c0-1.25-1.75-2.5-1.75-6A4.25 4.25 0 0 0 10 3.5M8.25 16.5h3.5',
  choice: (
    <>
      <circle cx="10" cy="10" r="6" />
      <circle className="icon__fill" cx="10" cy="10" r="2.5" />
    </>
  ),
  choices:
    'M5.5 4h9A1.5 1.5 0 0 1 16 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 14.5v-9A1.5 1.5 0 0 1 5.5 4M7 10l2.25 2.25L13 8',
  'yes-no': (
    <>
      <rect x="3" y="6" width="14" height="8" rx="4" />
      <circle className="icon__fill" cx="13" cy="10" r="2" />
    </>
  ),
  /** A text, with its box at the end. */
  consent: 'M4 4.5h12M4 8h12M9.5 13.5h6.5M4 13.25 5.25 14.5 7.5 11.75',
  rating: star,
  star,
  heart:
    'M10 16.25C6.3 13.6 3.25 11 3.25 7.75A3.5 3.5 0 0 1 10 6.6a3.5 3.5 0 0 1 6.75 1.15C16.75 11 13.7 13.6 10 16.25z',
  nps: (
    <>
      <path d="M3.5 13.5h13M3.5 11v5M16.5 11v5M7.75 12.25v2.5M12 12.25v2.5" />
      <circle className="icon__fill" cx="12" cy="7" r="2.25" />
    </>
  ),
  matrix: (
    <>
      <path d="M3.5 5h4M3.5 10h4M3.5 15h4" />
      <circle className="icon__fill" cx="11.25" cy="5" r="1.75" />
      <circle className="icon__fill" cx="16" cy="10" r="1.75" />
      <circle className="icon__fill" cx="11.25" cy="15" r="1.75" />
      <circle cx="16" cy="5" r="1.25" />
      <circle cx="11.25" cy="10" r="1.25" />
      <circle cx="16" cy="15" r="1.25" />
    </>
  ),
  table: 'M3.5 4h13v12h-13zM3.5 8h13M3.5 12h13M8.5 8v8',
  /** Some hours of some days of the week. */
  schedule: (
    <>
      <path d="M3.5 4h13v12h-13zM3.5 7h13M7.83 7v9M12.17 7v9" />
      <path d="M5.67 9v3.5M14.33 10.5V14" strokeWidth="2" />
    </>
  ),
  file: 'M5 3.5h6.25L15 7.25v9.25H5zM11.25 3.5v3.75H15M10 14V9.75M8 11.5l2-2 2 2',
  ranking: 'M5.5 4v12M3 6.5 5.5 4 8 6.5M3 13.5 5.5 16 8 13.5M11 5h6M11 10h4.5M11 15h3',
  grip: [5.5, 10, 14.5].map((y) => (
    <g key={y}>
      <circle className="icon__fill" cx="7.5" cy={y} r="1.25" />
      <circle className="icon__fill" cx="12.5" cy={y} r="1.25" />
    </g>
  )),
  draft: <circle cx="10" cy="10" r="6.5" strokeDasharray="3 2.84" />,
  'form-open': (
    <>
      <circle className="icon__fill" cx="10" cy="10" r="7.5" />
      <path className="icon__over" d="m6.75 10.2 2.2 2.2 4.3-4.7" />
    </>
  ),
  'form-closed': (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M7.25 10h5.5" />
    </>
  ),
  suspended: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M8.25 7.25v5.5M11.75 7.25v5.5" />
    </>
  ),
  computer: (
    <>
      <rect x="3" y="4" width="14" height="9" rx="1" />
      <path d="M10 13v3M7 16h6" />
    </>
  ),
  phone: (
    <>
      <rect x="6" y="3" width="8" height="14" rx="1.5" />
      <path d="M9.25 14.5h1.5" />
    </>
  ),
  sheet: 'M5 3.5h6.25L15 7.25v9.25H5zM11.25 3.5v3.75H15M7.5 10.5h5M7.5 13.25h5',
  picture: (
    <>
      <path d="M4.5 4.5h11a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1M3.75 14 8 9.75l3 3L12.5 11.25l3.75 3.5" />
      <circle className="icon__fill" cx="12.5" cy="7.75" r="1.25" />
    </>
  ),
  video: 'M4 5h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M8.5 7.75v4.5L12.25 10z',
  play: <path className="icon__fill" d="M7 4.75v10.5L15.5 10z" />,
  attach:
    'M14.75 9.25 9.4 14.6a3.05 3.05 0 0 1-4.3-4.3l5.75-5.75a2.05 2.05 0 0 1 2.9 2.9l-5.5 5.5a1 1 0 0 1-1.45-1.45l4.9-4.9',
  download: 'M10 4v8.5M6.5 9l3.5 3.5L13.5 9M4.5 16h11',
  list: 'M7.5 5.5h8.5M7.5 10h8.5M7.5 14.5h8.5M4 5.5h.01M4 10h.01M4 14.5h.01',
  shuffle:
    'M3.5 6.5h2.25L12 13.5h4M3.5 13.5h2.25l1.75-2M10.25 8.5 12 6.5h4M14 4.25l2.25 2.25L14 8.75M14 11.25l2.25 2.25L14 15.75',
  check: 'm4.5 10.5 3.5 3.5 7.5-8',
  saved:
    'M6.5 15.5a3.75 3.75 0 0 1-.6-7.45 4.5 4.5 0 0 1 8.7 1.1 3.2 3.2 0 0 1-.6 6.35zM8 11.5l1.5 1.5 2.75-3',
  /** What arrives, to be reviewed. */
  request: 'M3.5 11.5 5.25 4.5h9.5l1.75 7v4h-13zM3.5 11.5h3.75a2.75 2.75 0 0 0 5.5 0h3.75',
  quiz: 'M3.75 6.25 5 7.5l2.25-2.75M3.75 13.25l1.25 1.25 2.25-2.75M10 6.25h6.25M10 13.25h6.25',
  hit: (
    <>
      <circle className="icon__fill" cx="10" cy="10" r="7.5" />
      <path className="icon__over" d="m6.75 10.2 2.2 2.2 4.3-4.7" />
    </>
  ),
  /** Of an answer to a questionnaire: a part of it is right, or nobody has read it yet. */
  partly: (
    <>
      <circle cx="10" cy="10" r="6.75" />
      <path className="icon__fill" d="M10 3.25a6.75 6.75 0 0 0 0 13.5z" />
    </>
  ),
  pending: (
    <>
      <circle cx="10" cy="10" r="6.75" />
      <path d="M10 6.25V10l2.5 1.5" />
    </>
  ),
  missed: (
    <>
      <circle cx="10" cy="10" r="6.75" />
      <path d="m7.5 7.5 5 5M12.5 7.5l-5 5" />
    </>
  ),
  withdrawn: (
    <>
      <circle cx="10" cy="10" r="6.75" />
      <path d="M13.25 10h-6.5M9.25 7.5 6.75 10l2.5 2.5" />
    </>
  ),
  alert: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6.5v4M10 13.4v.1" />
    </>
  ),
  doubt: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="M8 8.25a2 2 0 1 1 2.9 1.8c-.6.3-.9.7-.9 1.35M10 13.75v.1" />
    </>
  ),
  clock,
  time: clock,
  left: 'M15.5 10h-11M9 5.5 4.5 10 9 14.5',
  right: 'M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5',
  close: 'm5.5 5.5 9 9M14.5 5.5l-9 9',
  back: 'M12 5 7 10l5 5',
  next: 'm8 5 5 5-5 5',
  present: (
    <>
      <rect x="3" y="4" width="14" height="9" rx="1" />
      <path d="M10 13v3M7 16h6" />
      <path className="icon__fill" d="M8.75 6.25v4.5l3.5-2.25z" />
    </>
  ),
  full: 'M4 7.5V4h3.5M12.5 4H16v3.5M16 12.5V16h-3.5M7.5 16H4v-3.5',
  keys: (
    <>
      <rect x="2.5" y="5" width="15" height="10" rx="1" />
      <path d="M5.5 8h.01M8.5 8h.01M11.5 8h.01M14.5 8h.01M7 12h6" />
    </>
  ),
  show: (
    <>
      <path d="M2.75 10S5.5 5.25 10 5.25 17.25 10 17.25 10 14.5 14.75 10 14.75 2.75 10 2.75 10z" />
      <circle cx="10" cy="10" r="2.25" />
    </>
  ),
  hide: (
    <>
      <path d="M2.75 10S5.5 5.25 10 5.25 17.25 10 17.25 10 14.5 14.75 10 14.75 2.75 10 2.75 10z" />
      <circle cx="10" cy="10" r="2.25" />
      <path d="M4.75 15.75 15.25 4.25" />
    </>
  ),
  open: 'M8.5 5H5v10h10v-3.5M11.5 4.5h4v4M15.5 4.5 9.5 10.5',
  menu: 'm6 8 4 4 4-4',
  down: 'M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5',
  search: 'M14 9A5 5 0 1 1 4 9a5 5 0 0 1 10 0m-1 4 3.5 3.5',
  inbox: 'M4 11.5 6 5h8l2 6.5V15H4zM4 11.5h3.5l1 1.75h3l1-1.75H16',
  columns: 'M4 4.5h12v11H4zM8 4.5v11M12 4.5v11',
  copy: 'M9 7.5h5.5A1.5 1.5 0 0 1 16 9v5.5a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 9 7.5M12.5 7.5V4H4v8.5h3.5',
  qr: 'M4 4h4.5v4.5H4zM11.5 4H16v4.5h-4.5zM4 11.5h4.5V16H4zM11.5 14v-2.5H13M16 11.5V16h-2.5',
  group: (
    <>
      <circle cx="7.5" cy="7.5" r="2.5" />
      <path d="M3 15.5c.4-2.6 2.2-4 4.5-4s4.1 1.4 4.5 4M12.5 5.25a2.5 2.5 0 0 1 0 4.5M14 11.75c1.7.5 2.8 1.8 3 3.75" />
    </>
  ),
  note: 'M4 4h12v8l-4 4H4zM16 12h-4v4M7 7.5h6M7 10.5h3',
  pencil: 'M4.5 15.5 5.25 12 13 4.25 15.75 7 8 14.75zM11.25 6 14 8.75',
  person: (
    <>
      <circle cx="10" cy="7" r="3" />
      <path d="M4 16.5c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5" />
    </>
  ),
  anonymous: (
    <>
      <path d="M3 9.5h14M6 9.5l1-5h6l1 5" />
      <circle cx="6.5" cy="13.5" r="2.25" />
      <circle cx="13.5" cy="13.5" r="2.25" />
      <path d="M8.75 13.25c.8-.5 1.7-.5 2.5 0" />
    </>
  ),
  reading: (
    <>
      <path d="M2.5 15.5 6.75 4.5 11 15.5M4 11.75h5.5" />
      <circle cx="14.5" cy="12.75" r="2.75" />
      <path d="M17.25 10v5.5" />
    </>
  ),
  listen: 'M3.5 8v4H6l4 3.25V4.75L6 8zM13 7.75c1 1.3 1 3.2 0 4.5M15.25 5.5c2.25 2.6 2.25 6.4 0 9',
  stop: <rect className="icon__fill" x="5" y="5" width="10" height="10" rx="1" />,
  move: 'M10 3.5v13M6.5 7 10 3.5 13.5 7M6.5 13l3.5 3.5 3.5-3.5',
  /** Only with an answer. */
  when: (
    <>
      <path d="M6.75 10h1.5c3 0 2.5-4.5 5-4.5M8.25 10c3 0 2.5 4.5 5 4.5" />
      <circle className="icon__fill" cx="4.75" cy="10" r="2" />
      <circle className="icon__fill" cx="15.25" cy="5.5" r="2" />
      <circle cx="15.25" cy="14.5" r="1.5" />
    </>
  ),
  /** To a page that is not the next one. */
  jump: (
    <>
      <path d="M3.5 11.5a6 6 0 0 1 11.5-1.75M15.5 5.5V10H11" />
      <circle className="icon__fill" cx="9.25" cy="14" r="1.75" />
    </>
  ),
  ask: 'M4 4h12v9.5H9.5L6 16.5v-3H4zM8.35 7.1a1.7 1.7 0 1 1 2.4 1.55c-.5.22-.75.5-.75 1M10 11.3h.01',
  flag: 'M5 17V3.75M5 4.5h9.5l-2 3.25 2 3.25H5',
  bold: 'M6 4.25h4.75a2.85 2.85 0 0 1 0 5.7H6zM6 9.95h5.5a2.9 2.9 0 0 1 0 5.8H6z',
  italic: 'M8.75 4.25h5M6.25 15.75h5M11.25 4.25l-2.5 11.5',
  underline: 'M6 3.75v5.5a4 4 0 0 0 8 0v-5.5M5 16.25h10',
  numbered: 'M9 5.5h7.5M9 14.5h7.5M3.75 4.25 5.25 3.5v4M3.75 12.9a1.2 1.2 0 1 1 2.1.8L3.75 16.5h2.5',
  link: 'M8.6 11.4a3 3 0 0 0 4.25 0l2.65-2.65a3 3 0 0 0-4.25-4.25L10.1 5.65M11.4 8.6a3 3 0 0 0-4.25 0L4.5 11.25a3 3 0 0 0 4.25 4.25l1.15-1.15',
  formula: 'M3 10.75h1.6L7 15.75l2.75-11.5H17M11.5 8.5l4.5 5.75M16 8.5l-4.5 5.75',
  clear: 'M4.5 6.25V4.5h9v1.75M9 4.5v11M7 15.5h4M12.75 11.5l4 4M16.75 11.5l-4 4',
  /** The line has the colour of what is being written. */
  letter: (
    <>
      <path d="M5.75 12.5 10 3 14.25 12.5M7.25 9.25h5.5" />
      <path className="icon__ink" d="M4.75 16h10.5" />
    </>
  ),
  format: (
    <>
      <path d="M3 15 7.25 4.5 11.5 15M4.5 11.5H10" />
      <path
        className="icon__fill"
        d="M14.5 7a.9.9 0 1 1 1.8 0 .9.9 0 0 1-1.8 0M14.5 11a.9.9 0 1 1 1.8 0 .9.9 0 0 1-1.8 0M14.5 15a.9.9 0 1 1 1.8 0 .9.9 0 0 1-1.8 0"
      />
    </>
  ),
  repeat: 'M4 10a6 6 0 0 1 10.25-4.25L16 7.5M16 4v3.5h-3.5M16 10a6 6 0 0 1-10.25 4.25L4 12.5M4 16v-3.5h3.5',
  web: (
    <>
      <circle cx="10" cy="10" r="6.75" />
      <path d="M3.25 10h13.5M10 3.25c4 4 4 9.5 0 13.5M10 3.25c-4 4-4 9.5 0 13.5" />
    </>
  ),
  print: 'M6.5 8V4h7v4M6.5 13.5H4V8h12v5.5h-2.5M6.5 11.5h7V16h-7z',
}

export type IconName = keyof typeof drawings

/** Only decoration: what it means is always written too. */
export function Icon({ name }: { name: IconName }) {
  const drawing = drawings[name]
  return (
    <svg className={`icon icon--${name}`} viewBox="0 0 20 20" aria-hidden="true">
      {typeof drawing === 'string' ? <path d={drawing} /> : drawing}
    </svg>
  )
}

interface MessageProps {
  title: string
  detail: string
  /** What can be done about it. */
  children?: ReactNode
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

/** The text of something that is chosen, as in a question. */
export const OptionName = ({ name }: { name: string }) => (
  <span className="option__text">
    <span className="option__name" data-name={name}>
      {name}
    </span>
  </span>
)
