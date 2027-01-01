import { type KeyboardEvent, useLayoutEffect, useRef } from 'react'
import { Icon } from '../pages/parts.tsx'
import { Missing } from './fields.tsx'
import { IconButton } from '../pages/icon-button.tsx'

interface Props {
  title: string
  help: string
  names: {
    one: (number: number) => string
    add: string
    remove: string
    removeThat: (text: string) => string
  }
  /** The identifier in the page of each one, by its place. */
  fieldOf: (index: number) => string
  texts: string[]
  missing?: string | undefined
  longest: number
  most?: number
  /** `field` is where it was written, to undo at once what is written without a pause. */
  onChange: (texts: string[], field?: string) => void
}

/** Several short texts, each one in its line. There is always one, even if it is still blank. */
export function TextList(props: Props) {
  const { title, help, names, fieldOf, missing, longest, most = Infinity, onChange } = props
  const texts = props.texts.length > 0 ? props.texts : ['']
  const helpId = `${fieldOf(0)}-help`
  const focusNext = useRef<number>(undefined)
  useLayoutEffect(() => {
    if (focusNext.current === undefined) return
    document.getElementById(fieldOf(focusNext.current))?.focus()
    focusNext.current = undefined
  })
  const add = (index: number) => {
    if (texts.length >= most) return
    focusNext.current = index
    onChange(texts.toSpliced(index, 0, ''))
  }
  const remove = (index: number) => {
    focusNext.current = Math.min(index, texts.length - 2)
    onChange(texts.toSpliced(index, 1))
  }
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    event.preventDefault()
    if (texts[index + 1] === '') document.getElementById(fieldOf(index + 1))?.focus()
    else if (texts[index]?.trim()) add(index + 1)
  }
  return (
    <fieldset className="choices" aria-describedby={helpId}>
      <legend className="question__label">{title}</legend>
      <ol>
        {texts.map((text, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- They are only texts, and they can be the same one.
          <li key={index} className="choice choice--form">
            <input
              className="input"
              id={fieldOf(index)}
              type="text"
              autoComplete="off"
              maxLength={longest}
              aria-label={names.one(index + 1)}
              value={text}
              onChange={({ target }) => onChange(texts.with(index, target.value), fieldOf(index))}
              onKeyDown={(event) => onKeyDown(event, index)}
            />
            {texts.length > 1 && (
              <IconButton
                icon="remove"
                label={names.remove}
                longLabel={names.removeThat(text.trim() || names.one(index + 1))}
                onPress={() => remove(index)}
              />
            )}
          </li>
        ))}
      </ol>
      {missing && <Missing>{missing}</Missing>}
      {texts.length < most && (
        <button type="button" className="choices__add" onClick={() => add(texts.length)}>
          <Icon name="plus" />
          {names.add}
        </button>
      )}
      <p className="prop__help" id={helpId}>
        {help}
      </p>
    </fieldset>
  )
}
