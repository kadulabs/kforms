import type { PublishedScore } from '@kaduforms/api'
import { isRouteErrorResponse, Link, Outlet, useLoaderData, useRouteError } from 'react-router'
import { Footer, Icon, Identity, MessagePage } from '../pages/parts.tsx'
import { InPages } from '../words/pages.tsx'
import { InLanguage, useWords } from '../words/reading-in.tsx'
import { AnsweredHead, AnsweredWithScore } from './own-submission-page.tsx'
import { OwnProblem } from './problem.tsx'

/** Who opens the link of an email can have no account. */
export const ScoreLayout = () => (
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

/** What somebody sent without its account, with its score. */
export function ScorePage() {
  const found = useLoaderData<PublishedScore>()
  return (
    <InLanguage form={found.form} only={found.language ?? found.form.language}>
      <AnsweredWithScore {...found} head={<AnsweredHead {...found} />} note={<OnlyYours />} />
    </InLanguage>
  )
}

const OnlyYours = () => (
  <p className="as-who">
    <Icon name="email" />
    <span>{useWords().marks.onlyYours}</span>
  </p>
)

/** Its link is not whole, or nobody can see it now. */
export function ScoreProblem() {
  const error = useRouteError()
  const { scoreGone } = useWords().own
  const isMissing = isRouteErrorResponse(error) && error.status === 404
  return isMissing ? <MessagePage {...scoreGone} /> : <OwnProblem />
}
