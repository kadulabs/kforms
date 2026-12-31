import type { Session } from '@kforms/api'
import { useState } from 'react'
import { isRouteErrorResponse, Link, NavLink, Outlet, useRouteError, useRouteLoaderData } from 'react-router'
import { signInAddress, signOut } from '../api.ts'
import { messages } from '../messages.ts'
import { Footer, useInstitution } from '../pages/parts.tsx'
import { Problem } from '../pages/problem.tsx'

const text = messages.manage

/** Who has signed in. */
export const usePerson = () => (useRouteLoaderData('session') as Session).person

/** What is around the pages of who manages the forms. */
export function ManageLayout() {
  const { name } = usePerson()
  const [isLeaving, setIsLeaving] = useState(false)
  const leave = async () => {
    setIsLeaving(true)
    location.assign(await signOut().catch(() => '/'))
  }
  return (
    <div className="app">
      <header className="app-bar">
        <Link className="identity identity--small" to="/">
          {useInstitution()}
        </Link>
        <nav className="tabs" aria-label={text.navigation}>
          <NavLink to="/manage" end>
            {text.myForms}
          </NavLink>
        </nav>
        <div className="app-bar__person">
          <span>{name}</span>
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
  const institution = useInstitution()
  if (!isRouteErrorResponse(error) || error.status !== 401) return <Problem />
  const { title, detail, retry } = text.signInFailed
  return (
    <div className="layout">
      <title>{`${title} · ${institution}`}</title>
      <header className="layout__side">
        <Link className="identity" to="/">
          {institution}
        </Link>
      </header>
      <div className="layout__main">
        <main className="page">
          <div className="block block--fit">
            <div className="message">
              <h1 className="message__title">{title}</h1>
              <p className="message__text">{detail}</p>
              <a className="button button--primary" href={signInAddress('/manage')}>
                {retry}
              </a>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}
