import type { Installation } from '@kforms/api'
import { useEffect, useState } from 'react'
import { getInstallation } from './api.ts'
import { messages } from './messages.ts'

type State = { name: 'loading' } | { name: 'failed' } | { name: 'ready'; installation: Installation }

export function App({ path }: { path: string }) {
  const [state, setState] = useState<State>({ name: 'loading' })

  useEffect(() => {
    const request = new AbortController()
    getInstallation(request.signal).then(
      (installation) => setState({ name: 'ready', installation }),
      () => request.signal.aborted || setState({ name: 'failed' }),
    )
    return () => request.abort()
  }, [])

  if (state.name === 'loading') return <Loading />
  if (state.name === 'failed') return <LoadError />
  const { institution } = state.installation
  return path === '/' ? <Home institution={institution} /> : <NotFound institution={institution} />
}

/** It is only seen if the answer takes a while: see `loading` in the styles. */
function Loading() {
  return (
    <main className="page page--alone">
      <p className="loading" role="status">
        {messages.loading}
      </p>
    </main>
  )
}

/** It has neither the name nor the colour of the university: they are what could not be loaded. */
function LoadError() {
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

function Home({ institution }: { institution: string }) {
  const { name, intro, empty } = messages.home
  return (
    <div className="layout">
      <title>{`${name} · ${institution}`}</title>
      <header className="layout__side">
        <h1 className="identity">{institution}</h1>
        <p className="intro">{intro}</p>
      </header>
      <div className="layout__main">
        <main className="page">
          <section className="block" aria-labelledby="forms">
            <h2 className="block__title" id="forms">
              {name}
            </h2>
            <div className="empty">
              <div className="message">
                <span className="empty__icon">
                  <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M7.5 5.5h8.5M7.5 10h8.5M7.5 14.5h8.5M4 5.5h.01M4 10h.01M4 14.5h.01" />
                  </svg>
                </span>
                <p className="message__title">{empty.title}</p>
                <p className="message__text">{empty.detail}</p>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </div>
  )
}

function NotFound({ institution }: { institution: string }) {
  const { title, detail, goHome } = messages.notFound
  return (
    <div className="layout">
      <title>{`${title} · ${institution}`}</title>
      <header className="layout__side">
        <a className="identity" href="/">
          {institution}
        </a>
      </header>
      <div className="layout__main">
        <main className="page">
          <div className="block block--fit">
            <div className="message">
              <h1 className="message__title">{title}</h1>
              <p className="message__text">{detail}</p>
              <a className="button button--primary" href="/">
                {goHome}
              </a>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <p>{messages.madeWith}</p>
    </footer>
  )
}
