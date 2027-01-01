import { type Ink, inks, linkOf, type Look } from '@kaduforms/core'
import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import { described, Property } from './fields.tsx'
import type { ListKind, LookTools } from './use-look.ts'
import type { RichKind } from './use-rich-text.ts'

// What some of the buttons of the bar open, under the field.

const text = messages.edit.properties.rich

export type BoxName = 'look' | 'list' | 'link' | 'formula' | 'datum' | 'gap' | 'way' | 'passage'

export interface ToolBoxProps {
  kind: RichKind
  tools: LookTools
  /** To close it and go on writing. */
  onDone: () => void
}

interface BoxProps {
  role: 'dialog' | 'menu'
  label: string
  className?: string
  /** What has to have the focus, if it is not what is chosen. */
  first?: string
  onDone: () => void
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void
  children: ReactNode
}

/** It begins in what there is to write, or in what is chosen now. */
export function Box({
  role,
  label,
  className = '',
  first = 'input:checked',
  onDone,
  onKeyDown,
  children,
}: BoxProps) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    box.current?.scrollIntoView({ block: 'nearest' })
    box.current?.querySelector<HTMLElement>(`[data-first], ${first}`)?.focus()
  }, [first])
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Its role is one of the two that there are.
    <div
      ref={box}
      className={`format-box ${className}`}
      role={role}
      aria-label={label}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onDone()
        } else onKeyDown?.(event)
      }}
    >
      {children}
    </div>
  )
}

const sizes = { small: 'small', normal: undefined, large: 'large' } as const

/** With the mouse, to choose is to finish. With the arrows of the keyboard, each one is seen in the text and it goes on. */
export function LookBox({ kind, tools, onDone }: ToolBoxProps) {
  const { chosen, setInk, setSize, clear } = tools
  const isPressed = useRef(false)
  const choose = (change: () => void) => {
    change()
    if (isPressed.current) onDone()
  }
  return (
    <Box
      role="dialog"
      label={kind === 'option' ? text.ink : text.look}
      onDone={onDone}
      onKeyDown={(event) => {
        isPressed.current = false
        if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return
        event.preventDefault()
        onDone()
      }}
    >
      <div className="format-box__looks" role="presentation" onPointerDown={() => (isPressed.current = true)}>
        <Picks legend={text.ink} className="inks">
          {([undefined, ...inks] satisfies (Ink | undefined)[]).map((ink) => (
            <Pick
              key={ink ?? 'normal'}
              name="ink"
              label={text.inks[ink ?? 'normal']}
              className={ink ? `ink-dot--${ink}` : ''}
              isChecked={chosen.ink === ink}
              onChoose={() => choose(() => setInk(ink))}
            />
          ))}
        </Picks>
        {kind !== 'option' && (
          <Picks legend={text.size} className="picks__items">
            {(Object.entries(sizes) as [keyof typeof sizes, Look['size'] | undefined][]).map(
              ([name, size]) => (
                <Pick
                  key={name}
                  name="size"
                  label={text.sizes[name]}
                  className={size ? `picks__item--${size}-letter` : ''}
                  isChecked={chosen.size === size}
                  onChoose={() => choose(() => setSize(size))}
                />
              ),
            )}
          </Picks>
        )}
      </div>
      <button
        type="button"
        className="choices__add"
        onClick={() => {
          clear()
          onDone()
        }}
      >
        <Icon name="clear" />
        {text.clear}
      </button>
    </Box>
  )
}

const Picks = ({
  legend,
  className,
  children,
}: {
  legend: string
  className: string
  children: ReactNode
}) => (
  <fieldset className="picks">
    <legend className="picks__name">{legend}</legend>
    <div className={className}>{children}</div>
  </fieldset>
)

interface PickProps {
  name: string
  label: string
  className: string
  isChecked: boolean
  onChoose: () => void
}

const Pick = ({ name, label, className, isChecked, onChoose }: PickProps) => (
  <label className={`picks__item ${className}`}>
    <input
      className="visually-hidden"
      type="radio"
      name={name}
      checked={isChecked}
      onChange={onChoose}
      // The one that was already chosen is also an answer.
      onClick={isChecked ? onChoose : undefined}
    />
    {label}
  </label>
)

const lists: { list: ListKind | undefined; icon: IconName; label: string }[] = [
  { list: 'dots', icon: 'list', label: text.lists.dots },
  { list: 'numbers', icon: 'numbered', label: text.lists.numbers },
  { list: undefined, icon: 'text', label: text.lists.none },
]

export function ListBox({ tools, onDone }: ToolBoxProps) {
  const { chosen, setList } = tools
  return (
    <Box
      role="menu"
      label={text.list}
      className="format-box--short"
      onDone={onDone}
      onKeyDown={(event) => {
        const by = { ArrowDown: 1, ArrowUp: -1 }[event.key]
        if (!by) return
        event.preventDefault()
        const all = [...event.currentTarget.querySelectorAll('button')]
        all.at((all.indexOf(event.target as HTMLButtonElement) + by) % all.length)?.focus()
      }}
    >
      {lists.map(({ list, icon, label }, index) => {
        const isFirst = chosen.list ? chosen.list === list : index === 0
        return (
          <button
            key={icon}
            type="button"
            className="format-item"
            role="menuitemradio"
            aria-checked={chosen.list === list}
            data-first={isFirst || undefined}
            tabIndex={isFirst ? 0 : -1}
            onClick={() => {
              setList(list)
              onDone()
            }}
          >
            <Icon name={icon} />
            {label}
            {chosen.list === list && <Icon name="check" />}
          </button>
        )
      })}
    </Box>
  )
}

export function LinkBox({ tools, onDone }: ToolBoxProps) {
  const { chosen, setLink, removeLink } = tools
  // As it was when it was opened: what is selected in the text does not change while it is open.
  const [before] = useState(chosen)
  const [written, setWritten] = useState(before.text)
  const [address, setAddress] = useState(before.link?.replace(/^mailto:/, '') ?? '')
  const [isWrong, setIsWrong] = useState(false)
  const id = useId()
  const to = {
    id: `${id}-to`,
    help: isWrong ? undefined : text.addressHelp,
    problem: isWrong ? text.notAnAddress : undefined,
  }
  return (
    <Box role="dialog" label={text.link} onDone={onDone}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          const link = linkOf(address)
          if (link === undefined) {
            setIsWrong(true)
            document.getElementById(to.id)?.focus()
            return
          }
          setLink(link, written.trim() ? written : address.trim())
          onDone()
        }}
      >
        {/* Several lines do not fit here, and stay as they are. */}
        {!before.text.includes('\n') && (
          <Property id={`${id}-text`} label={text.linkText}>
            <input
              id={`${id}-text`}
              className="input"
              type="text"
              autoComplete="off"
              maxLength={500}
              data-first={before.text ? undefined : true}
              value={written}
              onChange={({ target }) => setWritten(target.value)}
            />
          </Property>
        )}
        <Property {...to} label={text.address}>
          <input
            {...described(to)}
            className="input"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={2000}
            data-first
            value={address}
            onChange={({ target }) => {
              setAddress(target.value)
              setIsWrong(false)
            }}
          />
        </Property>
        <div className="format-box__foot">
          <button type="submit" className="button button--primary">
            {before.link === undefined ? text.addLink : text.changeLink}
          </button>
          <button type="button" className="link-button" onClick={onDone}>
            {text.cancel}
          </button>
          {before.link !== undefined && (
            <button
              type="button"
              className="link-button"
              onClick={() => {
                removeLink()
                onDone()
              }}
            >
              {text.removeLink}
            </button>
          )}
        </div>
      </form>
    </Box>
  )
}
