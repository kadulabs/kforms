import type { WrittenLetter } from '@kaduforms/api'
import { useLoaderData, useParams } from 'react-router'
import { LetterView } from '../letter/letter-view.tsx'
import { messages } from '../messages.ts'

const text = messages.submission.letters

/** What a form writes with a submission, for who sees it: also what its person cannot read yet. */
export function LetterPage() {
  const letter = useLoaderData<WrittenLetter>()
  const { slug, number } = useParams()
  const note = letter.isOnlyForTeam ? text.onlyForTeam.long : letter.isDraft && text.draft.long
  return (
    <LetterView
      letter={letter}
      back={`/manage/${slug}/submissions/${number}`}
      text={text}
      note={note && <aside className="letter__note">{note}</aside>}
    />
  )
}
