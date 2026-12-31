import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { messages } from '../messages.ts'
import { Footer, useInstitution } from './parts.tsx'

/** It is only seen if the answer takes a while: see `loading` in the styles. */
export function Loading() {
  return (
    <main className="page page--alone">
      <p className="loading" role="status">
        {messages.loading}
      </p>
    </main>
  )
}

/** It has neither the name nor the colour of the university: they can be what could not be loaded. */
export function LoadError() {
  const { title, detail, retry } = messages.loadError
  return (
    <>
      <main className="page page--alone">
        <div className="block block--fit">
          <div className="message" role="alert">
            <h1 className="message__title">{title}</h1>
            <p className="message__text">{detail}</p>
            <button type="button" className="button" onClick={() => location.reload()}>
              {retry}
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export function NotFound() {
  const institution = useInstitution()
  const { title, detail, goHome } = messages.notFound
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
              <Link className="button button--primary" to="/">
                {goHome}
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

/** What a page of the application could not show. */
export function Problem() {
  const error = useRouteError()
  return isRouteErrorResponse(error) && error.status === 404 ? <NotFound /> : <LoadError />
}
