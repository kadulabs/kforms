import type { Option } from '@kaduforms/core'
import { type KeyboardEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from '../pages/parts.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'
import { isTaken, PlacesLeft } from './places-left.tsx'
import { RichText } from './rich-text.tsx'
import { meant, searched } from './searched.ts'

interface Props {
  id: string
  /** What is asked. */
  label: string
  options: Option[]
  /** The identifiers of what is chosen, in the order in which it was. */
  chosen: string[]
  /** Several can be chosen. */
  isSeveral: boolean
  /** Nothing, to leave it blank. */
  onChoose: (option: string | undefined) => void
  onDrop: (option: string) => void
  isRequired: boolean | undefined
  isInvalid: boolean
  describedBy: string | undefined
  /** Only one submission is awaited of each option. */
  isOnce: boolean
}

/** How many options are passed with the keys of page up and page down. */
const aPage = 8

/**
 * A field to look for something in a long list. It is the one of https://www.w3.org/WAI/ARIA/apg/patterns/combobox/, and the focus
 * is always in the field.
 */
export function Finder(props: Props) {
  const {
    id,
    label,
    options,
    chosen,
    isSeveral,
    onChoose,
    onDrop,
    isRequired,
    isInvalid,
    describedBy,
    isOnce,
  } = props
  const { pick: text } = useWords().fill
  const langOf = useLang()
  /** What is being looked for. Nothing, if nobody has written since something was chosen. */
  const [query, setQuery] = useState<string>()
  const [isOpen, setIsOpen] = useState(false)
  const [active, setActive] = useState<string>()
  const field = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const found = useMemo(() => searched(options, query ?? ''), [options, query])
  const picked = chosen.flatMap((one) => options.find((option) => option.id === one) ?? [])
  const own = isSeveral ? '' : (picked[0]?.label ?? '')
  const idOf = (option: string) => `${id}-pick-${option}`
  /** Nobody else can choose it. Who had chosen it can leave it. */
  const isOut = (option: Option) => isTaken(option) && !chosen.includes(option.id)
  const hasFound = found.some(({ asksWhich, above }) => !asksWhich && !above)

  useLayoutEffect(() => {
    if (isOpen) list.current?.scrollIntoView({ block: 'nearest' })
  }, [isOpen])
  useLayoutEffect(() => {
    if (active !== undefined) document.getElementById(idOf(active))?.scrollIntoView({ block: 'nearest' })
  })

  const open = () => {
    setIsOpen(true)
    if (query === undefined) setActive(picked.at(-1)?.id)
  }
  const close = () => {
    setIsOpen(false)
    setQuery(undefined)
    setActive(undefined)
  }
  const choose = (option: string) => {
    if (options.some((each) => each.id === option && isOut(each))) return
    if (!isSeveral) {
      onChoose(option)
      close()
      return
    }
    if (chosen.includes(option)) onDrop(option)
    else onChoose(option)
    setActive(option)
    // The next thing that is written takes its place.
    field.current?.select()
  }
  const leave = () => {
    if (query !== undefined) {
      const option =
        query.trim() === ''
          ? undefined
          : meant(
              options.filter((each) => !isOut(each)),
              query,
            )?.id
      if (option === undefined ? !isSeveral && query.trim() === '' : !chosen.includes(option))
        onChoose(option)
    }
    close()
  }
  const goTo = (place: number) => setActive(found[Math.min(Math.max(place, 0), found.length - 1)]?.id)
  const press = (event: KeyboardEvent) => {
    const at = found.findIndex((option) => option.id === active)
    const steps: Record<string, number> = {
      ArrowDown: at + 1,
      ArrowUp: at === -1 ? found.length - 1 : at - 1,
      PageDown: at + aPage,
      PageUp: at - aPage,
    }
    const step = steps[event.key]
    if (step !== undefined) {
      event.preventDefault()
      if (isOpen) goTo(step)
      else open()
    } else if (event.key === 'Enter' && isOpen && !event.nativeEvent.isComposing) {
      // It chooses, and does not send the form.
      event.preventDefault()
      if (active !== undefined) choose(active)
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      close()
    }
  }
  const drop = (option: string) => {
    const next = picked[picked.findIndex((each) => each.id === option) + 1]
    flushSync(() => onDrop(option))
    const beside = next && document.getElementById(`${id}-drop-${next.id}`)
    ;(beside ?? field.current)?.focus()
  }
  return (
    <div className="finder">
      <div className="finder__field">
        <input
          ref={field}
          id={id}
          className="input finder__input"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={`${id}-list`}
          aria-activedescendant={isOpen && active !== undefined ? idOf(active) : undefined}
          aria-required={isRequired}
          aria-invalid={isInvalid || undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={isSeveral ? text.several : text.one}
          value={query ?? own}
          onFocus={({ target }) => target.select()}
          onClick={({ currentTarget }) => {
            if (query === undefined) currentTarget.select()
            open()
          }}
          onChange={({ target }) => {
            setQuery(target.value)
            setIsOpen(true)
            setActive(target.value.trim() ? searched(options, target.value)[0]?.id : undefined)
          }}
          onKeyDown={press}
          onBlur={leave}
        />
        {isOpen && (
          // The focus stays in the field: if not, it would be left.
          // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Nothing can be done with it: only its options.
          <div className="finder__panel" onMouseDown={(event) => event.preventDefault()}>
            {!hasFound && <p className="finder__none">{text.none}</p>}
            <div
              ref={list}
              className="finder__list"
              id={`${id}-list`}
              role="listbox"
              aria-label={label}
              aria-multiselectable={isSeveral || undefined}
            >
              {found.map((option) => {
                const isChosen = chosen.includes(option.id)
                return (
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- Its keys are the ones of the field.
                  <div
                    key={option.id}
                    id={idOf(option.id)}
                    role="option"
                    tabIndex={-1}
                    aria-selected={isChosen}
                    aria-disabled={isOut(option) || undefined}
                    className={`finder__one${option.id === active ? ' finder__one--active' : ''}`}
                    onClick={() => choose(option.id)}
                  >
                    <span className="finder__mark">{isChosen && <Icon name="check" />}</span>
                    <span className="finder__text">
                      <RichText text={option.label} marks={option.format?.label} />
                      {option.description && (
                        <small>
                          <RichText text={option.description} marks={option.format?.description} />
                        </small>
                      )}
                      {option.places !== undefined && (
                        <>
                          {' '}
                          <PlacesLeft places={option.places} isOnce={isOnce} />
                        </>
                      )}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
      <p className="visually-hidden" role="status">
        {isOpen && query?.trim() ? (hasFound ? text.found(found.length) : text.none) : ''}
      </p>
      {isSeveral && picked.length > 0 && (
        <ul className="taken" aria-label={text.chosen(picked.length)}>
          {picked.map((option) => (
            <li key={option.id} className="taken__one">
              <span lang={langOf(option.label)}>{option.label}</span>
              <button
                type="button"
                id={`${id}-drop-${option.id}`}
                className="icon-button"
                aria-label={`${text.drop} ${option.label}`}
                title={text.drop}
                onClick={() => drop(option.id)}
              >
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
