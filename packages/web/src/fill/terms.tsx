import type { Mark } from '@kaduforms/core'
import { useId, useState } from 'react'
import { useWords } from '../words/reading-in.tsx'
import { LongText } from './rich-text.tsx'

/** How many characters fit in a line, more or less. */
const perLine = 130
const linesIn = (text: string) =>
  text.split('\n').reduce((total, line) => total + Math.max(1, Math.ceil(line.length / perLine)), 0)
/** With more lines it is folded. The styles show a few less, so that there is always something to unfold. */
const most = 8

export const isFolded = (text: string): boolean => linesIn(text) > most

interface Props {
  text: string
  marks?: Mark[] | undefined
  /** Of the text, if it is short. If not, of what unfolds it: a field that described itself with all of it would never end. */
  id?: string
}

/** What somebody has to accept, or has accepted. All of it can be read here, also on paper. */
export function Terms({ text, marks, id }: Props) {
  const { fill: words } = useWords()
  const [isOpen, setIsOpen] = useState(false)
  const own = useId()
  if (!isFolded(text)) return <LongText className="terms" text={text} marks={marks} {...(id && { id })} />
  return (
    <div className="terms">
      {/* A link that is not seen can receive the focus. */}
      <div className={isOpen ? undefined : 'terms__folded'} id={own} onFocus={() => setIsOpen(true)}>
        <LongText className="" text={text} marks={marks} />
      </div>
      <button
        type="button"
        className="link-button terms__more"
        id={id}
        aria-expanded={isOpen}
        aria-controls={own}
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? words.fold : words.readWhole}
      </button>
    </div>
  )
}
