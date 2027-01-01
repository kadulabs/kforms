import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { MessagePage } from '../pages/parts.tsx'
import { useWords } from '../words/reading-in.tsx'

/** What could not be shown, without losing what is around. */
export function OwnProblem() {
  const error = useRouteError()
  const { app, own } = useWords()
  const isMissing = isRouteErrorResponse(error) && error.status === 404
  const { title, detail } = isMissing ? own.notFound : app.loadError
  return (
    <MessagePage title={title} detail={detail}>
      {isMissing ? (
        <Link className="button button--primary" to="/sent">
          {own.notFound.goBack}
        </Link>
      ) : (
        <button type="button" className="button" onClick={() => location.reload()}>
          {app.loadError.retry}
        </button>
      )}
    </MessagePage>
  )
}
