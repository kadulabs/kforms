import type { JoinedRequest, Reply } from '@kaduforms/api'
import { isRouteErrorResponse, Link, Outlet, useLoaderData, useParams, useRouteError } from 'react-router'
import { replyAt } from '../api.ts'
import { Footer, Icon, Identity, MessagePage } from '../pages/parts.tsx'
import { LinkedTo } from '../pages/linked-to.tsx'
import { InPages } from '../words/pages.tsx'
import { InLanguage, useWords } from '../words/reading-in.tsx'
import { JustChanged } from './just-changed.tsx'
import { AnsweredHead, AnsweredWithScore } from './own-submission-page.tsx'
import { OwnMessages } from './own-messages.tsx'
import { OwnState } from './own-state.tsx'
import { OwnProblem } from './problem.tsx'

/** Who opens the link of an email can have no account. */
export const ReplyLayout = () => (
  <InPages>
    <div className="app">
      <header className="app-bar">
        <Link className="identity identity--small" to="/">
          <Identity />
        </Link>
      </header>
      <Outlet />
      <Footer />
    </div>
  </InPages>
)

/** What somebody sent without its account, with its score or, if it is a request, in which state it is. */
export function ReplyPage() {
  const found = useLoaderData<Reply>()
  const { code } = useParams()
  const { own } = useWords()
  return (
    <InLanguage form={found.form} only={found.language ?? found.form.language}>
      <AnsweredWithScore
        {...found}
        address={`/reply/${code}`}
        head={
          <>
            <JustChanged />
            <AnsweredHead {...found} />
            <LinkedTo {...found} text={own} />
          </>
        }
        note={<Said {...found} />}
      />
    </InLanguage>
  )
}

function Said(found: Reply) {
  const { marks, own } = useWords()
  const { code } = useParams()
  return (
    <>
      <p className="as-who">
        <Icon name="email" />
        <span>
          {found.isReceived
            ? own.receivedOnlyYours
            : found.stateChanges
              ? own.request.onlyYours
              : found.score
                ? marks.onlyYours
                : own.letters.onlyYours}
        </span>
      </p>
      <OwnState {...found} address={replyAt(code!)} />
      <OwnMessages {...found} address={replyAt(code!)} />
    </>
  )
}

/** Its link is not whole, or nobody can see it now. */
export function ReplyProblem() {
  const error = useRouteError()
  const { replyGone, joined } = useWords().own
  const isMissing = isRouteErrorResponse(error) && error.status === 404
  if (isRouteErrorResponse(error) && error.status === 410) {
    const { number, into, address } = error.data as JoinedRequest
    return (
      <MessagePage title={joined.title} detail={joined.detail(number, into)}>
        {address && (
          <Link className="button button--primary" to={address}>
            {joined.open(into)}
          </Link>
        )}
      </MessagePage>
    )
  }
  return isMissing ? <MessagePage {...replyGone} /> : <OwnProblem />
}
