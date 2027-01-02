import { type ChangedHelp, findPart, type Form, languageName } from '@kaduforms/core'
import { nameOf } from '../edit/names.ts'
import { messages } from '../messages.ts'

const text = messages.versions.ofHelp
const { changing } = messages.doubts

/** The paragraphs that are not the same, and whether there are others around them, that are. */
export function onlyDifferent(before = '', after = ''): { before: string; after: string } {
  const [one, other] = [before, after].map((said) => said.split('\n')) as [string[], string[]]
  const shortest = Math.min(one.length, other.length)
  let start = 0
  while (start < shortest && one[start] === other[start]) start++
  let end = 0
  while (end < shortest - start && one.at(-1 - end) === other.at(-1 - end)) end++
  const cut = (lines: string[]) => {
    const said = lines
      .slice(start, lines.length - end)
      .join('\n')
      .trim()
    return said && `${start > 0 ? '… ' : ''}${said}${end > 0 ? ' …' : ''}`
  }
  return { before: cut(one), after: cut(other) }
}

const whichOf = ({ part: { kind }, isMore, language }: ChangedHelp) => {
  const label = isMore ? changing.more : kind === 'question' ? changing.help : changing.description
  return language ? changing.in(label, languageName(language)) : label
}

/** What each text of the help said, and what it says instead. */
export const HelpDifferences = ({ form, changes }: { form: Form; changes: ChangedHelp[] }) => (
  <ul>
    {changes.map((change) => {
      const { before, after } = onlyDifferent(change.before.text, change.after.text)
      return (
        <li key={change.place} className="change">
          <span className="change__kind">{messages.publish.changes.changed}</span>
          <div>
            <p>
              <strong>«{nameOf(findPart(form, change.part.id)!)}»</strong> {whichOf(change)}
            </p>
            {before || after ? (
              <dl className="key-change">
                <div>
                  <dt>{text.before}</dt>
                  <dd>{before || <i>{text.nothing}</i>}</dd>
                </div>
                <div>
                  <dt>{text.now}</dt>
                  <dd>{after || <i>{text.noLonger}</i>}</dd>
                </div>
              </dl>
            ) : (
              <p className="key-change">{text.onlyFormat}</p>
            )}
          </div>
        </li>
      )
    })}
  </ul>
)
