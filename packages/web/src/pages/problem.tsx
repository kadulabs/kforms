import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { useIsInside } from '../fill/inside.tsx'
import { loadingWords } from '../words/loading.ts'
import { InPages } from '../words/pages.tsx'
import { useWords } from '../words/reading-in.tsx'
import { Footer, Identity, MessagePage } from './parts.tsx'

/** It is only seen if the answer takes a while: see `loading` in the styles. */
export function Loading() {
  const { lang, text } = loadingWords()
  return (
    <main className="page page--alone">
      <p className="loading" role="status" lang={lang}>
        {text}
      </p>
    </main>
  )
}

/** It has neither the name nor the colour of the university: they can be what could not be loaded. */
export const LoadError = () => (
  <InPages>
    <NotLoaded />
  </InPages>
)

function NotLoaded() {
  const { title, detail, retry } = useWords().app.loadError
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

export const NotFound = () => (
  <InPages>
    <NothingHere />
  </InPages>
)

function NothingHere() {
  const { title, detail, goHome } = useWords().app.notFound
  if (useIsInside()) return <MessagePage title={title} detail={detail} />
  return (
    <div className="layout">
      <header className="layout__side">
        <Link className="identity" to="/">
          <Identity />
        </Link>
      </header>
      <div className="layout__main">
        <MessagePage title={title} detail={detail}>
          <Link className="button button--primary" to="/">
            {goHome}
          </Link>
        </MessagePage>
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
