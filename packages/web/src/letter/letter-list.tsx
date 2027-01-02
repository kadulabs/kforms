import type { LetterTitle } from '@kaduforms/api'
import { Link } from 'react-router'
import { useIsInside } from '../fill/inside.tsx'
import { Icon } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'

interface Props<Each extends LetterTitle> {
  letters: Each[]
  /** Of the page of what was sent: the one of each letter is under it. */
  address: string
  /** What has to be known of each one before opening it. */
  about?: (letter: Each) => string | undefined
}

/** What a form has written with a submission. Each one opens its own page, that is never inside another web. */
export function LetterList<Each extends LetterTitle>({ letters, address, about }: Props<Each>) {
  const langOf = useLang()
  const isInside = useIsInside()
  const { newTab } = useWords().embedded
  return (
    <ul className="handouts">
      {letters.map((letter) => {
        const { id, title } = letter
        const said = about?.(letter)
        const to = `${address}/letters/${id}`
        const what = (
          <>
            <Icon name="sheet" />
            <span lang={langOf(title)}>{title}</span> {said && <small>{said}</small>}
          </>
        )
        return (
          <li key={id}>
            {isInside ? (
              <a className="handout" href={to} target="_blank" rel="noopener noreferrer">
                {what} <span className="visually-hidden">({newTab})</span>
              </a>
            ) : (
              <Link className="handout" to={to}>
                {what}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
