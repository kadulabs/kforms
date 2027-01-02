import type { Mark, Passage } from '@kaduforms/core'
import { type CSSProperties, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Clash, PropertyTop, useWriter } from './company.tsx'
import { DatumBox, WayBox } from './datum-box.tsx'
import type { FormData } from './datum-names.ts'
import { FormulaBox } from './formula-box.tsx'
import { PassageBox, PassagePicker, useNewPassage } from './passage-box.tsx'
import { RichBar } from './rich-bar.tsx'
import { type BoxName, LinkBox, ListBox, LookBox } from './rich-box.tsx'
import type { Written } from './rich-nodes.ts'
import { useLook } from './use-look.ts'
import { type RichKind, useRichText } from './use-rich-text.ts'

const text = messages.edit.properties.rich

interface FieldProps {
  id: string
  /** Its name, for the ones of its buttons. */
  name: string
  kind: RichKind
  value: string | undefined
  marks: Mark[] | undefined
  onChange: (written: Written) => void
  /** What each submission says, that can be put in the text. */
  data?: FormData | undefined
  /** With which conditions some of the text is written. */
  passages?: Passage[] | undefined
  /** The conditions are the ones of the original, and here it is only said where each one is. */
  isTranslation?: boolean
  /** How many lines are seen when it is blank. */
  rows?: number
  /** An option that does have a line for its bar, over it. */
  hasRoom?: boolean
  /** If it is not the one of the page. */
  lang?: string
  className?: string
  placeholder?: string
  onEnter?: () => void
  onPasteLines?: (text: string) => boolean
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string | undefined
}

const boxes = { look: LookBox, list: ListBox, link: LinkBox, formula: FormulaBox }

/**
 * Where a text with its own look is written. While somebody writes in it, it has a bar with what can be done. In an option,
 * that has no room for it, only a button that opens it.
 */
export function RichField(props: FieldProps) {
  const {
    id,
    name,
    kind,
    value = '',
    marks,
    rows = 1,
    data,
    passages,
    isTranslation = false,
    hasRoom = kind !== 'option',
    className = '',
    placeholder,
    onChange,
    ...rest
  } = props
  const { onEnter, onPasteLines, ...aria } = rest
  const { field, editor } = useRichText({
    kind,
    text: value,
    marks,
    passages,
    most: kind === 'long' ? 10_000 : 500,
    onChange,
    onEnter,
    onPasteLines,
    data,
    onFormula: () => setBox('formula'),
    onDatum: () => setBox(tools.isAtGap() ? 'gap' : 'way'),
  })
  const tools = useLook(editor)
  const area = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<BoxName>()
  const [isAsked, setIsAsked] = useState(false)
  const hasBar = hasRoom || isAsked
  const goToText = () => {
    setBox(undefined)
    editor.focus()
  }
  const goToBar = () => {
    // It can be still to be painted.
    flushSync(() => setIsAsked(true))
    bar.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
  }
  const Opened = box && box in boxes && boxes[box as keyof typeof boxes]
  const { datum: chosen } = tools.chosen
  const ways = (chosen && data?.waysOf(chosen.written)) ?? []
  const hasPassages = data !== undefined && (!isTranslation || (passages ?? []).length > 0)
  const { passage, touchedPassage, canBePassage = false } = tools.chosen
  const newPassage = useNewPassage()
  const openBox = (next: BoxName | undefined) => {
    if (next === 'passage' && data && !isTranslation && !passage) {
      const { id: touched, showIf } = touchedPassage ?? {}
      const its = touched !== undefined && showIf ? { id: touched, showIf } : newPassage()
      if (!its) return
      tools.putPassage(its, data.say(its.showIf))
    }
    setBox(next)
  }
  return (
    <div
      ref={area}
      className={`rich-area${hasRoom ? '' : ' rich-area--option'}`}
      role="presentation"
      onBlur={({ currentTarget, relatedTarget }) => {
        // Also if it is only the window that loses it: then it still is where it was.
        if (currentTarget.contains(relatedTarget) || currentTarget.contains(document.activeElement)) return
        setBox(undefined)
        setIsAsked(false)
      }}
      onKeyDown={(event) => {
        if (event.altKey && event.key === 'F10') goToBar()
        else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && kind !== 'option')
          setBox('link')
        else return
        event.preventDefault()
      }}
    >
      {!hasRoom && (
        <button
          type="button"
          className="icon-button format-open"
          title={text.open}
          aria-label={text.of(name)}
          aria-expanded={isAsked}
          onMouseDown={(event) => event.preventDefault()}
          onClick={({ detail }) => {
            if (isAsked) setIsAsked(false)
            else if (detail > 0) setIsAsked(true)
            else goToBar()
          }}
        >
          <Icon name="format" />
        </button>
      )}
      {hasBar && (
        <RichBar
          ref={bar}
          name={name}
          kind={kind}
          tools={tools}
          box={box}
          hasData={data !== undefined}
          hasWays={ways.length > 0}
          gaps={tools.chosen.gaps ?? 0}
          canBePassage={
            hasPassages ? passage !== undefined || (canBePassage && data.groups.length > 1) : undefined
          }
          onBox={openBox}
          onTouch={() => {
            // Where it is always in sight, it can be pressed from anywhere else.
            if (!area.current?.contains(document.activeElement)) editor.focus()
          }}
          onLeave={goToText}
        />
      )}
      <div
        {...aria}
        ref={field}
        id={id}
        className={`input rich ${className}`}
        role="textbox"
        aria-multiline={kind === 'long'}
        aria-placeholder={placeholder}
        data-placeholder={value ? undefined : placeholder}
        contentEditable
        suppressContentEditableWarning
        style={{ '--rows': rows } as CSSProperties}
        onFocus={() => setBox(undefined)}
      />
      {(box === 'datum' || box === 'gap') && data && (
        <DatumBox
          key={tools.chosen.gap}
          gap={box === 'gap' ? chosen?.written : undefined}
          groups={data.groups}
          onChoose={(datum) => tools.putDatum(datum, data)}
          onDone={goToText}
        />
      )}
      {box === 'way' && data && chosen && ways.length > 0 && (
        <WayBox
          name={data.nameOf(chosen.written) ?? data.gone}
          ways={ways}
          chosen={chosen.as}
          onChoose={(as) => tools.setWay(as, data)}
          onDone={goToText}
        />
      )}
      {box === 'passage' &&
        data &&
        (isTranslation ? (
          <PassagePicker tools={tools} data={data} passages={passages ?? []} onDone={goToText} />
        ) : (
          <PassageBox tools={tools} data={data} onDone={goToText} />
        ))}
      {Opened && <Opened kind={kind} tools={tools} onDone={goToText} />}
    </div>
  )
}

interface Props extends Pick<
  FieldProps,
  'id' | 'value' | 'marks' | 'rows' | 'lang' | 'className' | 'data' | 'passages' | 'onChange'
> {
  kind?: RichKind
  label: string
  help?: string | undefined
  /** What is over it already says it. */
  hasHiddenLabel?: boolean
}

/** One of the properties, that is written with its own look. */
export function RichProperty({ kind = 'line', label, help, hasHiddenLabel, ...field }: Props) {
  const { id } = field
  const writer = useWriter(id)
  return (
    <div className={`prop${writer.className}`}>
      <PropertyTop note={writer.note}>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- As the label of any other field: who does not use a mouse is already in it. */}
        <span
          className={hasHiddenLabel ? 'visually-hidden' : 'question__label'}
          id={`${id}-label`}
          onClick={() => document.getElementById(id)?.focus()}
        >
          {label}
        </span>
      </PropertyTop>
      <div>
        <RichField
          {...field}
          name={label}
          kind={kind}
          aria-labelledby={`${id}-label`}
          aria-describedby={help && `${id}-help`}
        />
      </div>
      <Clash field={id} />
      {help && (
        <p className="prop__help" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  )
}

/** The marks of the texts of something, with the ones of one of them changed. */
export function withMarks<Name extends string>(
  format: { [Each in Name]?: Mark[] } | undefined,
  name: Name,
  marks: Mark[],
): { [Each in Name]?: Mark[] } | undefined {
  const next = Object.entries<Mark[]>({ ...format, [name]: marks }).filter(([, each]) => each.length > 0)
  return next.length > 0 ? (Object.fromEntries(next) as { [Each in Name]?: Mark[] }) : undefined
}
