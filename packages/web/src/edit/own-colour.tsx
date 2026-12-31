import { type Backdrop, backdrops } from '@kforms/core'
import { type CSSProperties, useState } from 'react'
import { canWrite, readColour, toWrite } from '../look/colour.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { OptionText } from './fields.tsx'

const text = messages.edit.look

/** As a style of React, and not written in the page: there the policy of security does not let it be. */
const withBrand = (color: string | undefined) => (color ? { '--brand': color } : {}) as CSSProperties

/** The colour that somebody has chosen, also while another theme is being looked at. */
export function useOwnColour() {
  const { state, writeLook } = useEditor()
  const { color, backdrop } = state.form.look ?? {}
  const [last, setLast] = useState<{ color: string; backdrop: Backdrop | undefined }>()
  if (color && (color !== last?.color || backdrop !== last.backdrop)) setLast({ color, backdrop })
  return {
    last: last?.color,
    style: withBrand(last?.color),
    /** `first` is the one that it has when there was none. */
    start: (first: string) => writeLook({ theme: 'own', ...(last ?? { color: first }) }),
  }
}

export function OwnColour() {
  const { state, writeLook } = useEditor()
  const { color = '', backdrop = 'soft' } = state.form.look ?? {}
  const [written, setWritten] = useState(color)
  const [last, setLast] = useState(color)
  // It has changed from outside, such as with the palette, or when it is undone.
  if (color !== last) {
    setLast(color)
    if (readColour(written) !== color) setWritten(color)
  }
  const isWrong = readColour(written) === undefined
  const write = (next: string) => {
    setWritten(next)
    const read = readColour(next)
    if (read && read !== color) writeLook({ color: read }, 'color')
  }
  return (
    <div className="own-colour" role="group" aria-label={text.own}>
      <div>
        <div className="own-colour__field">
          <input
            type="color"
            aria-label={text.choose}
            value={color || '#000000'}
            onChange={({ target }) => write(target.value)}
          />
          <input
            className="input"
            type="text"
            aria-label={text.written}
            aria-invalid={isWrong || undefined}
            aria-describedby={isWrong ? 'color-problem' : undefined}
            spellCheck={false}
            autoComplete="off"
            value={written}
            onChange={({ target }) => write(target.value)}
          />
        </div>
        {isWrong && (
          <p className="question__error" id="color-problem">
            <Icon name="alert" />
            <span>
              <span className="visually-hidden">{messages.fill.error}</span> {text.notAColour}
            </span>
          </p>
        )}
      </div>
      <div role="status">{color && !canWrite(color) && <Tuned color={color} />}</div>
      <fieldset className="picks">
        <legend className="picks__name">{text.backdrop}</legend>
        <div className="picks__items" style={withBrand(color)}>
          {backdrops.map((name) => (
            <label key={name} className={`picks__item picks__item--backdrop theme--own backdrop--${name}`}>
              <input
                className="visually-hidden"
                type="radio"
                name="backdrop"
                checked={backdrop === name}
                onChange={() => writeLook({ backdrop: name === 'soft' ? undefined : name })}
              />
              {text.backdrops[name]}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

/** It is not a mistake: it is told what is done with it, and seen. */
const Tuned = ({ color }: { color: string }) => (
  <div className="tuned look theme--own" style={withBrand(color)}>
    <p>{text.tuned.detail}</p>
    <p className="tuned__colours">
      <span>
        {text.tuned.own}
        <br />
        {color}
      </span>
      <span className="tuned__text">
        {text.tuned.toWrite}
        <br />
        {toWrite(color)}
      </span>
    </p>
    <div className="look__sample" inert>
      <span className="button button--primary">{messages.fill.next}</span>
      <label className="option">
        <input className="option__mark" type="radio" checked readOnly />
        <OptionText name={text.tuned.option} />
      </label>
    </div>
  </div>
)
