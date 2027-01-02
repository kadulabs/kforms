import type { Session } from '@kaduforms/api'
import { useState } from 'react'
import {
  isRouteErrorResponse,
  Link,
  NavLink,
  Outlet,
  useRouteError,
  useRouteLoaderData,
  useMatch,
  useSearchParams,
} from 'react-router'
import { signInAddress, signOut } from '../api.ts'
import { Footer, Identity, MessagePage } from '../pages/parts.tsx'
import { Problem } from '../pages/problem.tsx'
import { InPages } from '../words/pages.tsx'
import { useWords } from '../words/reading-in.tsx'

/** Who has signed in. */
const useSession = () => useRouteLoaderData('session') as Session
export const usePerson = () => useSession().person
/** How many requests wait for it, in all its forms. */
export const useRequests = () => useSession().requests ?? 0
/** Whether some of its forms takes doubts, or has any. */
export const useTakesDoubts = () => useSession().doubts !== undefined

/** What is around the pages of who has signed in. What is to manage is in Spanish, and what is for everybody, in its language. */
export const SignedInLayout = () => (
  <InPages isSpanish={!useMatch('/sent/*')}>
    <Layout />
  </InPages>
)

function Layout() {
  const { app: text, own } = useWords()
  const { person, managesForms, requests, doubts, missing, toReview } = useSession()
  /** What waits for it in its forms. Nothing if in none of them can wait anything. */
  const waiting = requests === undefined ? doubts : requests + (doubts ?? 0)
  const [isLeaving, setIsLeaving] = useState(false)
  const leave = async () => {
    setIsLeaving(true)
    location.assign(await signOut().catch(() => '/'))
  }
  return (
    <div className="app">
      <header className="app-bar">
        <Link className="identity identity--small" to="/">
          <Identity />
        </Link>
        <nav
          className={`tabs${waiting === undefined && toReview === undefined ? '' : ' tabs--many'}`}
          aria-label={text.navigation}
        >
          {managesForms && (
            <NavLink to="/manage" end>
              {text.myForms}
            </NavLink>
          )}
          {waiting !== undefined && (
            <NavLink to="/to-review">
              {text.toReview}
              {waiting > 0 && <span className="toolbar__count"> {waiting.toLocaleString('es-ES')}</span>}
            </NavLink>
          )}
          <NavLink to="/sent" end>
            {own.title}
            {missing !== undefined && <span className="toolbar__count"> {own.missing.inTab(missing)}</span>}
          </NavLink>
          {/* Only who runs the installation reviews them, and it is who makes the sections too. */}
          {toReview !== undefined && <NavLink to="/sections">{text.sections}</NavLink>}
          {toReview !== undefined && (
            <NavLink to="/reports">
              {text.reports}
              {toReview > 0 && (
                <span className="toolbar__count">
                  {' '}
                  {toReview.toLocaleString('es-ES')}
                  <span className="visually-hidden"> {text.waiting}</span>
                </span>
              )}
            </NavLink>
          )}
        </nav>
        <div className="app-bar__person">
          <span>{person.name}</span>
          <button
            type="button"
            className="link-button"
            aria-disabled={isLeaving || undefined}
            onClick={leave}
          >
            {text.signOut}
          </button>
        </div>
      </header>
      <Outlet />
      <Footer />
    </div>
  )
}

/** Somebody that wanted to sign in and could not. The other problems have the usual page. */
export function SignInProblem() {
  const error = useRouteError()
  if (!isRouteErrorResponse(error) || error.status !== 401) return <Problem />
  return (
    <InPages>
      <SignInFailed />
    </InPages>
  )
}

function SignInFailed() {
  const to = useSearchParams()[0].get('to') ?? '/manage'
  const { title, detail, retry } = useWords().app.signInFailed
  return (
    <div className="layout">
      <header className="layout__side">
        <Link className="identity" to="/">
          <Identity />
        </Link>
      </header>
      <div className="layout__main">
        <MessagePage title={title} detail={detail}>
          <a className="button button--primary" href={signInAddress(to)}>
            {retry}
          </a>
        </MessagePage>
        <Footer />
      </div>
    </div>
  )
}
