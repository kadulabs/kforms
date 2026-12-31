import type { Session } from '@kforms/api'
import { useState } from 'react'
import {
  isRouteErrorResponse,
  Link,
  NavLink,
  Outlet,
  useRouteError,
  useRouteLoaderData,
  useSearchParams,
} from 'react-router'
import { signInAddress, signOut } from '../api.ts'
import { messages } from '../messages.ts'
import { Footer, Identity, MessagePage } from '../pages/parts.tsx'
import { Problem } from '../pages/problem.tsx'

const text = messages.manage

/** Who has signed in. */
const useSession = () => useRouteLoaderData('session') as Session
export const usePerson = () => useSession().person

/** What is around the pages of who has signed in. */
export function SignedInLayout() {
  const { person, managesForms } = useSession()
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
        <nav className="tabs" aria-label={text.navigation}>
          {managesForms && (
            <NavLink to="/manage" end>
              {text.myForms}
            </NavLink>
          )}
          <NavLink to="/sent" end>
            {messages.own.title}
          </NavLink>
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
  const to = useSearchParams()[0].get('to') ?? '/manage'
  if (!isRouteErrorResponse(error) || error.status !== 401) return <Problem />
  const { title, detail, retry } = text.signInFailed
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
