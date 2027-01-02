import type { Mark } from '@kaduforms/core'
import { useId, useRef } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'
import { OwnDoubts, useDoubts } from './doubts.tsx'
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

/**
 * What only some need to know, and what its person has asked about it. It opens in its place, so that nobody has to leave the form
 * to read it.
 */
export function MoreHelp({ part, name, text, marks, isSample = false }: Props) {
  const { fill: words } = useWords()
  const { own } = useDoubts()
  const langOf = useLang()
  const asked = own.filter((doubt) => doubt.part === part)
  if (!text && asked.length === 0) return null
  return (
    <div className="helps">
      {text && (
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
          <WasEnough part={part} />
        </details>
      )}
      <OwnDoubts doubts={asked} />
    </div>
  )
}

/** At the end of the help, if the form takes doubts. Who says that it was not enough can ask in that moment. */
function WasEnough({ part }: { part: string }) {
  const { fill, doubts } = useWords()
  const { ask, say, enough } = useDoubts()
  const id = useId()
  const next = useRef<HTMLElement>(null)
  if (!ask || !say) return null
  const isSolved = enough[part]
  const answer = (isEnough: boolean) => {
    flushSync(() => say(part, isEnough))
    // What was pressed is not there any more.
    next.current?.focus()
    if (!isEnough) ask(part)
  }
  if (isSolved === undefined)
    return (
      <div className="more-help__ask" role="group" aria-labelledby={id}>
        <span id={id}>{doubts.solved}</span>
        <button type="button" className="button" onClick={() => answer(true)}>
          {fill.yes}
        </button>
        <button type="button" className="button" onClick={() => answer(false)}>
          {fill.no}
        </button>
      </div>
    )
  return isSolved ? (
    <p className="more-help__ask" tabIndex={-1} ref={(element) => void (next.current = element)}>
      {doubts.thanks}
    </p>
  ) : (
    <p className="more-help__ask">
      <button
        type="button"
        className="link-button"
        ref={(element) => void (next.current = element)}
        onClick={() => ask(part)}
      >
        {doubts.askMore}
      </button>
    </p>
  )
}
