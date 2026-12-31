import { type KeyboardEvent, memo, useLayoutEffect, useRef, useState } from 'react'
import { useDrawing } from '../formulas/drawing.ts'
import { messages } from '../messages.ts'
import { type GroupName, type MathSymbol, symbols } from './symbols.ts'

const text = messages.edit.properties.rich.formula
const groups = Object.keys(symbols) as GroupName[]

/** With the arrows, from one to another. It is only one stop for the tabulator. */
const goWithArrows = (event: KeyboardEvent<HTMLElement>, perLine?: number) => {
  const buttons = [...event.currentTarget.querySelectorAll('button')]
  const at = buttons.indexOf(event.target as HTMLButtonElement)
  const next = {
    ArrowRight: (at + 1) % buttons.length,
    ArrowLeft: at - 1,
    Home: 0,
    End: -1,
    ...(perLine && {
      ArrowDown: Math.min(at + perLine, buttons.length - 1),
      ArrowUp: Math.max(at - perLine, 0),
    }),
  }[event.key]
  if (next === undefined || at < 0) return
  event.preventDefault()
  buttons.at(next)?.focus()
}

interface Props {
  id: string
  onPress: (symbol: MathSymbol) => void
}

/** The symbols, by groups, to write one without knowing its name. */
export const FormulaKeys = memo(({ id, onPress }: Props) => {
  const [group, setGroup] = useState<GroupName>('basic')
  const [stop, setStop] = useState(0)
  return (
    <div className="keys">
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- What can be reached is each one of its tabs. */}
      <div
        className="keys__groups"
        role="tablist"
        aria-label={text.groupsName}
        onKeyDown={(event) => goWithArrows(event)}
      >
        {groups.map((name) => (
          <button
            key={name}
            type="button"
            className="keys__group"
            role="tab"
            id={`${id}-${name}`}
            aria-selected={group === name}
            aria-controls={`${id}-keys`}
            tabIndex={group === name ? 0 : -1}
            onFocus={() => {
              setGroup(name)
              setStop(0)
            }}
            onClick={() => setGroup(name)}
          >
            {text.groups[name]}
          </button>
        ))}
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The arrows go from one of its buttons to another. */}
      <div
        className="keys__items"
        role="tabpanel"
        id={`${id}-keys`}
        aria-labelledby={`${id}-${group}`}
        onKeyDown={(event) => goWithArrows(event, 12)}
      >
        {symbols[group].map((symbol, index) => (
          <button
            key={symbol.name}
            type="button"
            className={`key${symbol.size ? ` key--${symbol.size}` : ''}`}
            title={`${text.symbols[symbol.name]}: ${symbol.math.replaceAll('□', '')}`}
            aria-label={text.symbols[symbol.name]}
            tabIndex={index === stop ? 0 : -1}
            onFocus={() => setStop(index)}
            onClick={() => onPress(symbol)}
          >
            <Face symbol={symbol} />
          </button>
        ))}
      </div>
    </div>
  )
})

function Face({ symbol: { math, face = math } }: { symbol: MathSymbol }) {
  const inside = useRef<HTMLSpanElement>(null)
  const drawing = useDrawing()
  useLayoutEffect(() => {
    drawing?.draw(face, inside.current!)
  }, [drawing, face])
  return <span ref={inside} aria-hidden="true" />
}
