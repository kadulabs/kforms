import type { WrittenLetter } from '@kaduforms/api'
import { isRouteErrorResponse, Link, useLoaderData, useParams, useRouteError } from 'react-router'
import { SignInProblem } from '../manage/layout.tsx'
import { MessagePage } from '../pages/parts.tsx'
import { InPages } from '../words/pages.tsx'
import { InLanguage, useWords } from '../words/reading-in.tsx'
import { LetterView } from './letter-view.tsx'

/** With an account, or with a link. */
const useBack = () => {
  const { number, code } = useParams()
  return code === undefined ? `/sent/${number}` : `/reply/${code}`
}

/** For who sent the form. All the page is in the language of the letter. */
export function OwnLetterPage() {
  const letter = useLoaderData<WrittenLetter>()
  return (
    <InLanguage form={letter} only={letter.language}>
      <OwnLetter letter={letter} />
    </InLanguage>
  )
}

function OwnLetter({ letter }: { letter: WrittenLetter }) {
  const { letters } = useWords().own
  const text = letter.isReceived ? { ...letters, back: letters.backToReceived } : letters
  return <LetterView letter={letter} back={useBack()} text={text} />
}

/** It is not there yet, or not any more. */
export function LetterProblem() {
  const error = useRouteError()
  if (!isRouteErrorResponse(error) || error.status !== 404) return <SignInProblem />
  return (
    <InPages>
      <Gone />
    </InPages>
  )
}

function Gone() {
  const back = useBack()
  const { letters } = useWords().own
  return (
    <MessagePage {...letters.gone}>
      <Link className="button button--primary" to={back}>
        {letters.back}
      </Link>
    </MessagePage>
  )
}
