import { newOption, type Option, placeAtTheEnd } from '@kforms/core'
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

/** The ones that are added with a mark, that go after the others. */
const atTheEnd = {
  other: { asksWhich: true },
  all: { above: 'all' },
  none: { above: 'none' },
} satisfies Record<string, Partial<Option>>
const isLike = (option: Option, kind: Partial<Option>) =>
  Object.entries(kind).every(([name, value]) => option[name as keyof Option] === value)

/** Where a new one goes: after the others of its kind, and before the ones that are always at the end. */
const placeFor = (options: Option[], added: Option) =>
  options.findLastIndex((each) => placeAtTheEnd(each) <= placeAtTheEnd(added)) + 1

const isBlank = ({ label, description }: Option) => !label.trim() && !description

interface Props {
  options: Option[]
  /** Then «none of the above» cannot be checked with another one. */
  areSeveral?: boolean
  /** `field` is where it was written, if it was written. */
  onChange: (options: Option[], field?: string) => void
}

/** The options of a question. To press Enter in one goes to the next one, and to paste a list adds all of them. */
export function OptionsProperty({ options, areSeveral = false, onChange }: Props) {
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
  const add = (added: Option, index = placeFor(options, added)) =>
    onChange(options.toSpliced(index, 0, added))
  const addBlank = (index?: number) => {
    const added = newOption()
    focusNext.current = added
    add(added, index)
  }
  const goToNext = (index: number) => {
    const next = options[index + 1]
    if (next && isBlank(next)) document.getElementById(fieldOf(next))?.focus()
    else addBlank(placeAtTheEnd(options[index]!) > 0 ? undefined : index + 1)
  }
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
      <button type="button" className="choices__add" onClick={() => addBlank()}>
        <Icon name="plus" />
        {text.addOption}
      </button>
      <p className="prop__help" id="options-help">
        {text.optionsHelp}
      </p>
      {Object.entries(atTheEnd).map(([name, kind]) => {
        const label = text.atTheEnd[name as keyof typeof atTheEnd]
        return (
          <CheckProperty
            key={name}
            label={text.add(label)}
            help={name === 'other' ? text.otherHelp : areSeveral ? text.aboveHelp : undefined}
            isChecked={options.some((each) => isLike(each, kind))}
            onChange={(isChecked) =>
              isChecked
                ? add({ ...newOption(label), ...kind })
                : onChange(options.filter((each) => !isLike(each, kind)))
            }
          />
        )
      })}
    </fieldset>
  )
}
