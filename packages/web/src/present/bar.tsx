import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import { Address, type Where } from './where.tsx'

const text = messages.present

interface ControlProps {
  icon: IconName
  name: string
  /** The one that does the same: `F`. Without it, only its drawing is seen. */
  letter?: string | undefined
  shortcut?: string
  isDisabled?: boolean
  onPress: () => void
}

/** Each one with its key: that is how they are learnt. */
function Control({ icon, name, letter, shortcut, isDisabled = false, onPress }: ControlProps) {
  return (
    <button
      type="button"
      className="show__control"
      title={name}
      aria-label={letter ? text.withKey(name, letter) : name}
      aria-keyshortcuts={shortcut ?? letter}
      aria-disabled={isDisabled || undefined}
      onClick={isDisabled ? undefined : onPress}
    >
      <Icon name={icon} />
      {letter && (
        <kbd className="keycap" aria-hidden="true">
          {letter}
        </kbd>
      )}
    </button>
  )
}

export interface BarProps {
  /** Nothing if it does not receive submissions, or where it is already seen bigger. */
  where: Where | undefined
  isLost: boolean
  /** To go from a question to another. */
  moves: ReactNode
  /** Nothing where there are no results. */
  results?: { isHidden: boolean; onChange: () => void } | undefined
  /** Nothing if the question does not have a right answer. */
  right?: { isShown: boolean; onChange: () => void } | undefined
  onCode?: (() => void) | undefined
  hasLetters: boolean
  isFull: boolean
  onFull: () => void
  onKeys: () => void
  /** The page before. */
  leaveTo: string
}

/** For who is beside the computer. It is always there: nobody has to remember how it appears. */
export function Bar({
  where,
  isLost,
  moves,
  results,
  right,
  onCode,
  hasLetters,
  isFull,
  onFull,
  onKeys,
  leaveTo,
}: BarProps) {
  const only = (letter: string) => (hasLetters ? letter : undefined)
  return (
    <footer className="show__bar">
      <p className="show__where">
        <span role="status">{isLost && text.lost}</span>
        {!isLost && where && <Address where={where} />}
      </p>
      <nav className="show__moves" aria-label={text.questions}>
        {moves}
      </nav>
      <div className="show__controls">
        {right && (
          <Control
            icon="hit"
            name={right.isShown ? text.hideRight : text.showRight}
            letter={only('C')}
            onPress={right.onChange}
          />
        )}
        {results && (
          <Control
            icon={results.isHidden ? 'show' : 'hide'}
            name={results.isHidden ? text.showResults : text.hideResults}
            letter={only('R')}
            onPress={results.onChange}
          />
        )}
        {onCode && <Control icon="qr" name={text.showCode} letter={only('Q')} onPress={onCode} />}
        <Control
          icon="full"
          name={isFull ? text.leaveFullScreen : text.fullScreen}
          letter={only('F')}
          onPress={onFull}
        />
        <Control icon="keys" name={text.keys} letter={only('?')} onPress={onKeys} />
        <Link
          className="show__control"
          title={text.leave}
          aria-label={text.withKey(text.leave, 'Esc')}
          aria-keyshortcuts="Escape"
          to={leaveTo}
        >
          <Icon name="close" />
          <kbd className="keycap" aria-hidden="true">
            Esc
          </kbd>
        </Link>
      </div>
    </footer>
  )
}

interface MovesProps {
  number: number
  total: number
  hasLetters: boolean
  onPrevious: () => void
  /** Nothing in the last one. */
  onNext: (() => void) | undefined
  onList: () => void
}

export const Moves = ({ number, total, hasLetters, onPrevious, onNext, onList }: MovesProps) => (
  <>
    <Control icon="back" name={text.previous} shortcut="ArrowLeft" onPress={onPrevious} />
    <button
      type="button"
      className="show__control show__place"
      title={text.goTo}
      aria-keyshortcuts="L"
      onClick={onList}
    >
      <span className="visually-hidden">{text.question}</span>
      {text.place(number, total)}
      <span className="visually-hidden">{hasLetters ? text.toGoWith : text.toGo}</span>
      {hasLetters && <kbd className="keycap">L</kbd>}
    </button>
    <Control
      icon="next"
      name={text.next}
      shortcut="ArrowRight"
      isDisabled={!onNext}
      onPress={onNext ?? (() => undefined)}
    />
  </>
)
