import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { messages } from '../messages.ts'
import { MessagePage } from '../pages/parts.tsx'

/** What could not be shown, without losing what is around. */
export function OwnProblem() {
  const error = useRouteError()
  const isMissing = isRouteErrorResponse(error) && error.status === 404
  const { title, detail } = isMissing ? messages.own.notFound : messages.loadError
  return (
    <MessagePage title={title} detail={detail}>
      {isMissing ? (
        <Link className="button button--primary" to="/sent">
          {messages.own.notFound.goBack}
        </Link>
      ) : (
        <button type="button" className="button" onClick={() => location.reload()}>
          {messages.loadError.retry}
        </button>
      )}
    </MessagePage>
  )
}
