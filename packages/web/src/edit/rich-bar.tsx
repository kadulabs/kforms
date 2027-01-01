import { type KeyboardEvent, type Ref, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon, type IconName } from '../pages/parts.tsx'
import type { BoxName } from './rich-box.tsx'
import type { LookTools } from './use-look.ts'
import type { RichKind } from './use-rich-text.ts'

const text = messages.edit.properties.rich
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent)

interface Tool {
  icon: IconName
  label: string
  /** The key that does the same, with Ctrl. */
  shortcut?: string
  /** What is also read, beside its icon. */
  seen?: string
  className?: string
  isOn?: boolean
  /** Now there is nothing that it can change. */
  isOff?: boolean
  onPress: () => void
  'aria-pressed'?: boolean
  'aria-haspopup'?: 'dialog' | 'menu'
  'aria-expanded'?: boolean
  'aria-disabled'?: boolean
}

interface Props {
  ref: Ref<HTMLDivElement>
  /** Of what it changes the look. */
  name: string
  kind: RichKind
  tools: LookTools
  box: BoxName | undefined
  /** What each submission says can be put in it. */
  hasData: boolean
  /** The datum that is chosen can be written in another way. */
  hasWays: boolean
  /** In how many places there is still something to put. */
  gaps: number
  /** What is chosen can be written only with a condition. Nothing, if there are no conditions here. */
  canBePassage?: boolean | undefined
  onBox: (box: BoxName | undefined) => void
  /** With the mouse, that does not take the focus away from the text. */
  onTouch: () => void
  /** Back to the text. */
  onLeave: () => void
}

/** The buttons for the look of what is being written. With the keyboard they are only one stop, and the arrows go from one to another. */
export function RichBar(props: Props) {
  const { ref, name, kind, tools, box, hasData, hasWays, gaps, canBePassage, onBox, onTouch, onLeave } = props
  const { chosen, toggle } = tools
  const { title: datum, name: datumName } = messages.edit.letters.data
  const { title: way } = messages.edit.letters.ways
  const { gap } = messages.edit.letters
  const { title: passage, name: passageName } = messages.edit.letters.passage
  const [last, setLast] = useState<IconName>()
  const format = (icon: 'bold' | 'italic' | 'underline', shortcut: string): Tool => ({
    icon,
    label: text[icon],
    shortcut,
    'aria-pressed': chosen.formats.includes(icon),
    onPress: () => toggle(icon),
  })
  const opens = (icon: IconName, its: BoxName, label: string): Tool => ({
    icon,
    label,
    'aria-haspopup': its === 'list' ? 'menu' : 'dialog',
    'aria-expanded': box === its,
    onPress: () => onBox(box === its ? undefined : its),
  })
  /** A formula has no other look: to write it is all that can be done. */
  const isFormula = chosen.formula !== undefined
  const groups: Tool[][] = [
    ...(gaps > 0
      ? [
          [
            {
              icon: 'right' as const,
              label: gap.next(gaps),
              seen: gap.left(gaps),
              'aria-haspopup': 'dialog' as const,
              onPress() {
                // The one that is pressed again is left for later.
                if (chosen.gap === undefined || box === 'gap') tools.goToGap()
                onBox('gap')
              },
            },
          ],
        ]
      : []),
    ...(hasData
      ? [
          [
            { ...opens('plus', 'datum', datum), seen: datumName },
            { ...opens('pencil', 'way', way), isOff: !hasWays },
          ],
        ]
      : []),
    ...(canBePassage === undefined
      ? []
      : [
          [
            {
              ...opens('when', 'passage', passage),
              seen: passageName,
              isOn: chosen.passage !== undefined,
              isOff: !canBePassage,
            },
          ],
        ]),
    [format('bold', 'B'), format('italic', 'I'), format('underline', 'U')],
    [
      {
        ...opens('letter', 'look', kind === 'option' ? text.ink : text.look),
        ...(chosen.ink && { className: `ink-dot--${chosen.ink}` }),
      },
      ...(kind === 'long' ? [{ ...opens('list', 'list', text.list), isOn: chosen.list !== undefined }] : []),
    ],
    ...(kind === 'option'
      ? []
      : [[{ ...opens('link', 'link', text.link), shortcut: 'K', isOn: chosen.link !== undefined }]]),
    [{ ...opens('formula', 'formula', text.formula.name), isOn: isFormula }],
  ]
  const first = hasData ? 'plus' : 'bold'
  const stop = groups.flat().find(({ icon }) => icon === last)?.icon ?? first
  const goTo = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onLeave()
      return
    }
    const buttons = [...event.currentTarget.querySelectorAll('button')]
    const at = buttons.indexOf(event.target as HTMLButtonElement)
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: -1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    buttons.at(next % buttons.length)?.focus()
  }
  return (
    <div
      ref={ref}
      className="format"
      role="toolbar"
      tabIndex={-1}
      aria-label={text.of(name)}
      onKeyDown={goTo}
      // What is selected in the text still is.
      onMouseDown={(event) => {
        event.preventDefault()
        onTouch()
      }}
    >
      {groups.map((group) => (
        <span className="format__group" key={group[0]!.icon}>
          {group.map(
            ({ icon, label, shortcut, seen, isOn, isOff: isIdle, className = '', onPress, ...state }) => {
              const isOff = isIdle || (isFormula && icon !== 'formula')
              return (
                <button
                  key={icon}
                  type="button"
                  className={`format__button ${isOn ? 'format__button--on' : ''} ${seen ? 'format__button--named' : ''} ${className}`}
                  title={shortcut ? `${label} (${isMac ? '⌘' : 'Ctrl+'}${shortcut})` : label}
                  aria-label={label}
                  {...state}
                  aria-disabled={isOff || undefined}
                  tabIndex={stop === icon ? 0 : -1}
                  onFocus={() => setLast(icon)}
                  onClick={isOff ? undefined : onPress}
                >
                  <Icon name={icon} />
                  {seen}
                </button>
              )
            },
          )}
        </span>
      ))}
    </div>
  )
}
