import type { LetterTitle } from '@kaduforms/api'
import { Link } from 'react-router'
import { Icon } from '../pages/parts.tsx'
import { useLang } from '../words/reading-in.tsx'

interface Props<Each extends LetterTitle> {
  letters: Each[]
  /** Of the page of what was sent: the one of each letter is under it. */
  address: string
  /** What has to be known of each one before opening it. */
  about?: (letter: Each) => string | undefined
}

/** What a form has written with a submission. Each one opens its own page. */
export function LetterList<Each extends LetterTitle>({ letters, address, about }: Props<Each>) {
  const langOf = useLang()
  return (
    <ul className="handouts">
      {letters.map((letter) => {
        const { id, title } = letter
        const said = about?.(letter)
        return (
          <li key={id}>
            <Link className="handout" to={`${address}/letters/${id}`}>
              <Icon name="sheet" />
              <span lang={langOf(title)}>{title}</span> {said && <small>{said}</small>}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
