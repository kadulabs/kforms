import type { Mark } from '@kaduforms/core'
import { Icon } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'
import { LongText } from './rich-text.tsx'

interface Props {
  /** The one of the question, the block or the page. */
  part: string
  /** What that part is called, for who does not see what is over it. */
  name: string | undefined
  text: string | undefined
  marks?: Mark[] | undefined
  isSample?: boolean
}

const idOf = (part: string) => `more-help-${part}`

/** Somebody is reading it: then it is also said aloud. */
export const isHelpOpen = (part: string): boolean =>
  document.getElementById(idOf(part))?.hasAttribute('open') ?? false

/** What only some need to know. It opens in its place, so that nobody has to leave the form to read it. */
export function MoreHelp({ part, name, text, marks, isSample = false }: Props) {
  const { fill: words } = useWords()
  const langOf = useLang()
  if (!text) return null
  return (
    <details className="fold more-help" id={idOf(part)} inert={isSample}>
      <summary>
        {words.moreHelp}
        {name?.trim() && (
          <span className="visually-hidden">
            : <span lang={langOf(name)}>{name}</span>
          </span>
        )}
        <Icon name="menu" />
      </summary>
      <LongText className="more-help__text" text={text} marks={marks} />
    </details>
  )
}
