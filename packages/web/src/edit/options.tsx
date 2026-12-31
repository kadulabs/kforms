import { newOption, type Option } from '@kforms/core'
import { type ClipboardEvent, useLayoutEffect, useRef } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { CheckProperty } from './fields.tsx'
import { IconButton } from './icon-button.tsx'
import { ids } from './ids.ts'

const text = messages.edit.properties.question
const bar = messages.edit.bar

const fieldOf = ({ id }: Option) => ids.option(id)
/** A line of a list that comes from another program, without its dash or its number. */
const cleanLine = (line: string) => line.replace(/^\s*([-*•·]|\d+[.)])\s+/, '').trim()

const isBlank = ({ label, description }: Option) => !label.trim() && !description

interface Props {
  options: Option[]
  /** `field` is where it was written, if it was written. */
  onChange: (options: Option[], field?: string) => void
}

/** The options of a question. To press Enter in one goes to the next one, and to paste a list adds all of them. */
export function OptionsProperty({ options, onChange }: Props) {
  const focusNext = useRef<Option>(undefined)
  useLayoutEffect(() => {
    if (!focusNext.current) return
    document.getElementById(fieldOf(focusNext.current))?.focus()
    focusNext.current = undefined
  })
  const write = (index: number, changes: Partial<Option>) => {
    const { description, ...option } = { ...options[index]!, ...changes }
    const field = `${option.id} ${Object.keys(changes).join(' ')}`
    onChange(options.with(index, { ...option, ...(description && { description }) }), field)
  }
  const addAt = (index: number) => {
    const added = newOption()
    focusNext.current = added
    onChange(options.toSpliced(index, 0, added))
  }
  const goToNext = (index: number) => {
    const next = options[index + 1]
    if (next && isBlank(next)) document.getElementById(fieldOf(next))?.focus()
    else addAt(options[index]!.asksWhich ? index : index + 1)
  }
  /** «Other» stays at the end. */
  const end = options.at(-1)?.asksWhich ? options.length - 1 : options.length
  const move = (index: number, by: -1 | 1) =>
    onChange(options.with(index, options[index + by]!).with(index + by, options[index]!))
  const remove = (index: number) => {
    focusNext.current = options[index + 1] ?? options[index - 1]
    onChange(options.toSpliced(index, 1))
  }
  const paste = (event: ClipboardEvent, index: number) => {
    const labels = event.clipboardData
      .getData('text')
      .split(/[\r\n]+/)
      .map((line) => cleanLine(line).slice(0, 500))
      .filter(Boolean)
    if (labels.length < 2) return
    event.preventDefault()
    const added = labels.map((label) => newOption(label))
    focusNext.current = added.at(-1)
    // The ones that were waiting for a text are not needed any more.
    onChange(
      options.flatMap((option, at) => [...(isBlank(option) ? [] : [option]), ...(at === index ? added : [])]),
    )
  }
  const hasOther = options.some(({ asksWhich }) => asksWhich)
  return (
    <fieldset className="choices" aria-describedby="options-help">
      <legend className="question__label">{text.options}</legend>
      <ol>
        {options.map((option, index) => {
          const name = option.label.trim() || text.option(index + 1)
          return (
            <li key={option.id} className="choice">
              <input
                className="input"
                id={fieldOf(option)}
                type="text"
                maxLength={500}
                autoComplete="off"
                aria-label={text.option(index + 1)}
                value={option.label}
                onChange={({ target }) => write(index, { label: target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) goToNext(index)
                }}
                onPaste={(event) => paste(event, index)}
              />
              <IconButton
                icon="up"
                label={bar.up}
                longLabel={`${bar.up} «${name}»`}
                isDisabled={index === 0}
                onPress={() => move(index, -1)}
              />
              <IconButton
                icon="down"
                label={bar.down}
                longLabel={`${bar.down} «${name}»`}
                isDisabled={index === options.length - 1}
                onPress={() => move(index, 1)}
              />
              <IconButton
                icon="remove"
                label={bar.remove}
                longLabel={`${bar.remove} «${name}»`}
                onPress={() => remove(index)}
              />
              <input
                className="input choice__more"
                type="text"
                maxLength={500}
                autoComplete="off"
                aria-label={text.optionDescription(index + 1)}
                placeholder={text.optionDescriptionHint}
                value={option.description ?? ''}
                onChange={({ target }) => write(index, { description: target.value })}
              />
            </li>
          )
        })}
      </ol>
      <button type="button" className="choices__add" onClick={() => addAt(end)}>
        <Icon name="plus" />
        {text.addOption}
      </button>
      <p className="prop__help" id="options-help">
        {text.optionsHelp}
      </p>
      <CheckProperty
        label={text.addOther}
        help={text.addOtherHelp}
        isChecked={hasOther}
        onChange={(isChecked) =>
          onChange(
            isChecked
              ? [...options, { ...newOption(text.other), asksWhich: true }]
              : options.filter(({ asksWhich }) => !asksWhich),
          )
        }
      />
    </fieldset>
  )
}
