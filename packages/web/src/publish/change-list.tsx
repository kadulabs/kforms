import type { DraftAuthor } from '@kaduforms/api'
import { type Form, type Page, questionsOf } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { type Change, changesOf } from './changes.ts'

const text = messages.publish.changes

export interface SignedChange extends Change {
  /** Who has done it. Nothing if it is not known, or if there is nobody else. */
  who?: string
}

/** What will be different when `after` takes the place of `before`, with who has changed each thing. */
export function signedChanges(
  before: Form,
  after: Form,
  submissions: number,
  authors: DraftAuthor[],
): SignedChange[] {
  const changes = changesOf(before, after, submissions)
  if (authors.every(({ isYou }) => isYou)) return changes
  const questions = new Set([before, after].flatMap(({ pages }) => questionsOf(pages)).map(({ id }) => id))
  const ofTeam = new Set([before, after].flatMap(({ team }) => (team ? partsIn(team) : [])))
  return changes.map((change) => {
    // What is of the whole form is called as in `compareForms`, and its author as in `touchedIn`.
    const isIts = ({ part }: DraftAuthor) =>
      questions.has(change.id)
        ? part === change.id
        : change.id === 'parts'
          ? part === '/order' || (!part.startsWith('/') && !questions.has(part) && !ofTeam.has(part))
          : change.id === 'team'
            ? ofTeam.has(part)
            : part === `/${change.id}`
    const its = authors.filter(isIts)
    const others = [...new Set(its.filter(({ isYou }) => !isYou).map(({ name }) => name))]
    const names = [...(its.some(({ isYou }) => isYou) ? [text.you] : []), ...others]
    return names.length > 0 ? { ...change, who: text.who(names) } : change
  })
}

const partsIn = (page: Page): string[] => [
  page.id,
  ...page.blocks.flatMap(({ id, questions }) => [id, ...questions.map((question) => question.id)]),
]

export const ChangeList = ({ changes }: { changes: SignedChange[] }) => {
  const isSigned = changes.some(({ who }) => who)
  return (
    <ul>
      {changes.map(({ id, kind, name, detail, who }) => (
        <li key={`${kind} ${id}`} className={`change${isSigned ? ' change--who' : ''}`}>
          <span className="change__kind">{kind}</span>
          <p>
            <strong>{name}</strong> {detail}
          </p>
          {who && <span className="change__who">{who}</span>}
        </li>
      ))}
    </ul>
  )
}
