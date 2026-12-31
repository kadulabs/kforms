import { newOption, type Option, placeAtTheEnd } from '@kforms/core'
import { type ClipboardEvent, type KeyboardEvent, type ReactNode, useLayoutEffect, useRef } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { CheckProperty } from './fields.tsx'
import { IconButton } from '../pages/icon-button.tsx'
import { ids } from './ids.ts'
import { OptionImageProperty } from './image-property.tsx'

const text = messages.edit.properties.question
const bar = messages.edit.bar

/** A row, or an option. */
type Item = Pick<Option, 'id' | 'label' | 'description' | 'image'>

/** A line of a list that comes from another program, without its dash or its number. */
const cleanLine = (line: string) => line.replace(/^\s*([-*•·]|\d+[.)])\s+/, '').trim()

const isBlank = ({ label, description, image }: Item) => !label.trim() && !description && !image

type Changes = { [Name in keyof Item]?: Item[Name] | undefined }

interface ListProps<Each extends Item> {
  /** What they are, in words. */
  names: typeof text.options | typeof text.rows
  items: Each[]
  newItem: (label?: string) => Each
  fieldOf: (id: string) => string
  help?: string
  /** No more of them can be added. */
  most?: number
  hasDescriptions?: boolean
  /** They are sentences, that take several lines. */
  areLong?: boolean
  /** Where a new one goes, if it is not at the end. */
  placeFor?: (item: Each) => number
  /** What goes beside the description of each one. `write` changes it. */
  renderBeside?: (item: Each, name: string, write: (changes: Changes, field?: string) => void) => ReactNode
  /** `field` is where it was written, if it was written. */
  onChange: (items: Each[], field?: string) => void
  children?: ReactNode
}

/** A list of texts. To press Enter in one goes to the next one, and to paste a list adds all of them. */
export function ListProperty<Each extends Item>(props: ListProps<Each>) {
  const { names, items, newItem, fieldOf, help, most = Infinity, renderBeside, onChange, children } = props
  const { hasDescriptions = false, areLong = false, placeFor = () => items.length } = props
  const focusNext = useRef<Each>(undefined)
  useLayoutEffect(() => {
    if (!focusNext.current) return
    document.getElementById(fieldOf(focusNext.current.id))?.focus()
    focusNext.current = undefined
  })
  const isFull = items.length >= most
  const helpId = `${names.id}-help`
  const write = (index: number, changes: Changes, field = Object.keys(changes).join(' ')) => {
    const item = items[index]!
    const next = Object.entries({ ...item, ...changes }).filter(([, value]) => value !== undefined)
    onChange(items.with(index, Object.fromEntries(next) as Each), `${item.id} ${field}`)
  }
  const addBlank = (index?: number) => {
    if (isFull) return
    const added = newItem()
    focusNext.current = added
    onChange(items.toSpliced(index ?? placeFor(added), 0, added))
  }
  const goToNext = (index: number) => {
    const next = items[index + 1]
    if (next && isBlank(next)) document.getElementById(fieldOf(next.id))?.focus()
    // After the last one of its kind, and not in the middle of the ones that are always at the end.
    else addBlank(Math.min(index + 1, placeFor(newItem())))
  }
  const move = (index: number, by: -1 | 1) =>
    onChange(items.with(index, items[index + by]!).with(index + by, items[index]!))
  const remove = (index: number) => {
    focusNext.current = items[index + 1] ?? items[index - 1]
    onChange(items.toSpliced(index, 1))
  }
  const paste = (event: ClipboardEvent, index: number) => {
    const labels = event.clipboardData
      .getData('text')
      .split(/[\r\n]+/)
      .map((line) => cleanLine(line).slice(0, 500))
      .filter(Boolean)
    if (labels.length < 2) return
    event.preventDefault()
    // The ones that were waiting for a text are not needed any more.
    const room = most - items.filter((item) => !isBlank(item)).length
    const added = labels.slice(0, Math.max(0, room)).map((label) => newItem(label))
    if (added.length === 0) return
    focusNext.current = added.at(-1)
    onChange(items.flatMap((item, at) => [...(isBlank(item) ? [] : [item]), ...(at === index ? added : [])]))
  }
  return (
    <fieldset className="choices" aria-describedby={help && helpId}>
      <legend className="question__label">{names.title}</legend>
      <ol>
        {items.map((item, index) => {
          const name = item.label.trim() || names.one(index + 1)
          const field = {
            className: 'input',
            id: fieldOf(item.id),
            maxLength: 500,
            autoComplete: 'off',
            'aria-label': names.one(index + 1),
            value: item.label,
            onChange: ({ target }: { target: { value: string } }) =>
              write(index, { label: target.value.replace(/\s*[\r\n]+\s*/g, ' ') }),
            onKeyDown: (event: KeyboardEvent) => {
              if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
              event.preventDefault()
              goToNext(index)
            },
            onPaste: (event: ClipboardEvent) => paste(event, index),
          }
          return (
            <li key={item.id} className="choice">
              {areLong ? <textarea {...field} rows={1} /> : <input {...field} type="text" />}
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
                isDisabled={index === items.length - 1}
                onPress={() => move(index, 1)}
              />
              <IconButton
                icon="remove"
                label={bar.remove}
                longLabel={`${bar.remove} «${name}»`}
                onPress={() => remove(index)}
              />
              {hasDescriptions && (
                <input
                  className="input choice__more"
                  type="text"
                  maxLength={500}
                  autoComplete="off"
                  aria-label={text.optionDescription(index + 1)}
                  placeholder={text.optionDescriptionHint}
                  value={item.description ?? ''}
                  onChange={({ target }) => write(index, { description: target.value || undefined })}
                />
              )}
              {renderBeside?.(item, name, (changes, written) => write(index, changes, written))}
            </li>
          )
        })}
      </ol>
      <button
        type="button"
        className="choices__add"
        aria-disabled={isFull || undefined}
        onClick={() => addBlank()}
      >
        <Icon name="plus" />
        {names.add}
      </button>
      {help && (
        <p className="prop__help" id={helpId}>
          {help}
        </p>
      )}
      {children}
    </fieldset>
  )
}

/** The ones that are added with a mark, that go after the others. */
const atTheEnd = {
  other: { asksWhich: true },
  all: { above: 'all' },
  none: { above: 'none' },
} satisfies Record<string, Partial<Option>>
const isLike = (option: Option, kind: Partial<Option>) =>
  Object.entries(kind).every(([name, value]) => option[name as keyof Option] === value)

interface OptionsProps {
  /** Its identifier. */
  question: string
  options: Option[]
  /** Then «none of the above» cannot be checked with another one. */
  areSeveral?: boolean
  /** In a list where an image cannot be seen. */
  areClosed?: boolean
  onChange: (options: Option[], field?: string) => void
}

/** The options to choose from. */
export function OptionsProperty(props: OptionsProps) {
  const { question, options, areSeveral = false, areClosed = false, onChange } = props
  /** After the others of its kind, and before the ones that are always at the end. */
  const placeFor = (added: Option) =>
    options.findLastIndex((each) => placeAtTheEnd(each) <= placeAtTheEnd(added)) + 1
  return (
    <ListProperty
      names={text.options}
      items={options}
      newItem={newOption}
      fieldOf={ids.option}
      help={text.optionsHelp}
      hasDescriptions
      placeFor={placeFor}
      {...(!areClosed && {
        renderBeside: ({ id, image }, name, write) => (
          <OptionImageProperty
            question={question}
            option={id}
            name={name}
            image={image}
            onChange={(next, field) => write({ image: next }, field)}
          />
        ),
      })}
      onChange={onChange}
    >
      {Object.entries(atTheEnd).map(([name, kind]) => {
        const label = text.atTheEnd[name as keyof typeof atTheEnd]
        return (
          <CheckProperty
            key={name}
            label={text.add(label)}
            help={name === 'other' ? text.otherHelp : areSeveral ? text.aboveHelp : undefined}
            isChecked={options.some((each) => isLike(each, kind))}
            onChange={(isChecked) => {
              const added = { ...newOption(label), ...kind }
              onChange(
                isChecked
                  ? options.toSpliced(placeFor(added), 0, added)
                  : options.filter((each) => !isLike(each, kind)),
              )
            }}
          />
        )
      })}
    </ListProperty>
  )
}
