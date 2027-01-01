import type { WrittenLetter } from '@kaduforms/api'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { LetterSheet } from './letter-sheet.tsx'

interface Props {
  letter: WrittenLetter
  back: string
  text: { back: string; advice: string; print: string }
  /** What who reads it has to know before printing it. */
  note?: ReactNode
}

/** A letter alone in its page, with a bar to go back and to print it. Nothing of the bar is printed. */
export function LetterView({ letter, back, text, note }: Props) {
  const { timeZone } = useInstallation()
  return (
    <div className="paper">
      {/* If it is kept as a PDF, it is the name of the file. */}
      <title>{`${letter.title} ${letter.number}`}</title>
      <header className="paper__bar">
        <Link className="back" to={back}>
          <Icon name="back" />
          {text.back}
        </Link>
        <p>{text.advice}</p>
        <button type="button" className="button button--primary" onClick={() => print()}>
          <Icon name="print" />
          {text.print}
        </button>
      </header>
      {note}
      <LetterSheet letter={letter} timeZone={timeZone} />
    </div>
  )
}
