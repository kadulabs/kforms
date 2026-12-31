import type { Scale } from '@kaduforms/core'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'

interface Props {
  scale: Scale
  id: string
  /** What there is in the field: it can be a text, or nothing. */
  value: unknown
  onChange: (level: number) => void
}

/** One of several levels, side by side, with what the first and the last ones mean. */
export function Levels({ scale: { first, last, symbol, lowLabel, highLabel }, id, value, onChange }: Props) {
  const { fill: text } = useWords()
  const langOf = useLang()
  const levels = Array.from({ length: last - first + 1 }, (_, index) => first + index)
  const chosen = levels.find((level) => `${level}` === `${value ?? ''}`)
  /** Also what it means, that is seen under it. */
  const nameOf = (level: number) => {
    const meaning = level === first ? lowLabel : level === last ? highLabel : undefined
    const name = symbol === 'number' ? `${level}` : text.levelOf(level, last)
    return meaning ? `${name}, ${meaning}` : name
  }
  return (
    <div className="scale">
      <div className={`levels levels--${symbol}`}>
        {levels.map((level, index) => (
          <label key={level} className="level">
            <input
              className="visually-hidden"
              type="radio"
              name={id}
              // The summary of the errors goes to the first one.
              id={index === 0 ? id : `${id}-${level}`}
              aria-label={nameOf(level)}
              checked={level === chosen}
              onChange={() => onChange(level)}
            />
            {symbol === 'number' ? <span>{level}</span> : <Icon name={symbol} />}
          </label>
        ))}
      </div>
      <div className="scale__ends" aria-hidden="true">
        <span lang={langOf(lowLabel)}>{lowLabel}</span>
        <span className="scale__chosen">{chosen !== undefined && text.levelOf(chosen, last)}</span>
        <span lang={langOf(highLabel)}>{highLabel}</span>
      </div>
    </div>
  )
}
