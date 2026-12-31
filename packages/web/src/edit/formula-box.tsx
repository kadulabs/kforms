import {
  type KeyboardEvent,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { aloud } from '../formulas/aloud.ts'
import type { FormulaMistake } from '../formulas/draw.ts'
import { loadDrawing, useDrawing } from '../formulas/drawing.ts'
import { Formula } from '../formulas/formula.tsx'
import { gap } from '../formulas/gap.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { described, EitherProperty, Property } from './fields.tsx'
import { FormulaKeys } from './formula-keys.tsx'
import type { ToolBoxProps } from './rich-box.tsx'
import { gapFrom, type MathSymbol, withSymbol } from './symbols.ts'

const text = messages.edit.properties.rich
const words = text.formula

/** What somebody could write for something that has another name. */
const others: Record<string, string> = {
  '\\raiz': '\\sqrt',
  '\\root': '\\sqrt',
  '\\fraccion': '\\frac',
  '\\fraction': '\\frac',
  '\\suma': '\\sum',
  '\\integral': '\\int',
  '\\infinito': '\\infty',
  '\\infinity': '\\infty',
  '\\alfa': '\\alpha',
  '\\limite': '\\lim',
  '\\por': '\\times',
  '\\vector': '\\vec',
}

function sayMistake(mistake: FormulaMistake): string {
  const { mistakes } = words
  switch (mistake.code) {
    case 'unknown':
      return mistakes.unknown(mistake.detail, others[mistake.detail.toLowerCase()])
    case 'unknown-block':
      return mistakes.unknownBlock(mistake.detail)
    case 'without-its-part':
      return mistakes.withoutItsPart(mistake.detail)
    case 'extra':
      return mistakes.extra(mistake.detail)
    case 'not-here':
      return mistakes.notHere(mistake.detail)
    case 'open-brace':
      return mistakes.openBrace
    case 'extra-brace':
      return mistakes.extraBrace
    case 'open-bracket':
      return mistakes.openBracket
    case 'open-block':
      return mistakes.openBlock
    case 'incomplete':
      return mistakes.incomplete
    case 'twice':
      return mistakes.twice
    case 'other':
      return mistakes.other
  }
}

const proposedFor = (markup: string) => aloud(markup).slice(0, 400)

/** Beside the panel, over the form, because it does not fit in the panel. What is behind waits. */
export function FormulaBox({ kind, tools, onDone }: ToolBoxProps) {
  const { chosen, setFormula, removeFormula } = tools
  // As it was when it was opened: what is chosen in the text does not change while it is open.
  const [before] = useState(chosen.formula)
  const drawing = useDrawing()
  const [math, setMath] = useState(before?.math ?? '')
  /** Only if it is not the proposed one, and of which formula it was, to say that it is not that one any more. */
  const [said, setSaid] = useState(() => before && { text: before.text, of: before.math })
  const [ownLine, setOwnLine] = useState(before?.ownLine ?? false)
  /** The one that nobody is writing any more. Until then, nothing is wrong. */
  const [checked, setChecked] = useState<string>()
  const [good, setGood] = useState(math)
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const id = useId()

  const written = math.trim()
  const mistake = useMemo(() => (written ? drawing?.mistakeIn(written) : undefined), [drawing, written])
  if (drawing && !mistake && good !== written) setGood(written)
  const proposed = useMemo(() => (drawing && good ? proposedFor(drawing.drawnAs(good)) : ''), [drawing, good])
  if (said && said.of === good && said.text === proposed) setSaid(undefined)
  const reading = said?.text ?? proposed
  const shown = useDeferredValue(good)

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    const { length } = field.current!.value
    field.current!.setSelectionRange(length, length)
    return () => element.close()
  }, [])
  useEffect(() => {
    const timer = setTimeout(() => setChecked(math), 1000)
    return () => clearTimeout(timer)
  }, [math])

  const press = useCallback((symbol: MathSymbol) => {
    const area = field.current!
    const { selectionStart: from, selectionEnd: to, value } = area
    const { added, ...next } = withSymbol({ text: value, from, to }, symbol)
    area.focus()
    // As if it was written, so that it can be undone.
    if (!document.execCommand('insertText', false, added)) area.setRangeText(added)
    area.setSelectionRange(next.from, next.to)
  }, [])

  const isWrong = checked === math && mistake !== undefined
  const [problem, setProblem] = useState<{ of: string; text: string }>()
  const code = {
    id: `${id}-math`,
    help: isWrong || problem?.of === written ? undefined : words.writeHelp,
    problem: isWrong ? sayMistake(mistake) : problem?.of === written ? problem.text : undefined,
  }
  const say = {
    id: `${id}-aloud`,
    help: said && said.of !== written ? words.aloudIsOld : words.aloudHelp,
  }

  const finish = async () => {
    const missing = !written ? words.mistakes.nothing : written.includes(gap) ? words.mistakes.gap : undefined
    if (missing) setProblem({ of: written, text: missing })
    // With a slow connection, it can be written before what draws it is here.
    const ready = drawing ?? (await loadDrawing())
    if (missing || ready?.mistakeIn(written)) {
      setChecked(math)
      const at = math.indexOf(gap)
      field.current?.focus()
      if (at >= 0) field.current?.setSelectionRange(at, at + gap.length)
      return
    }
    const read = said?.text ?? (ready ? proposedFor(ready.drawnAs(written)) : '')
    setFormula({
      math: written,
      text: read.replaceAll(/\s+/g, ' ').trim() || written,
      ...(ownLine && { ownLine }),
    })
    onDone()
  }
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The keys that would do something in the text that is behind stay here.
    <dialog
      ref={dialog}
      className="formula-box"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault()
        onDone()
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <h2 className="props__title" id={`${id}-title`}>
        <Icon name="formula" />
        {words.name}
      </h2>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void finish()
        }}
      >
        <div
          className={`formula-view${isWrong ? ' formula-view--old' : ''}`}
          role="group"
          aria-label={words.view}
        >
          {shown ? (
            <Formula math={shown} text={proposed} ownLine={ownLine} />
          ) : (
            !isWrong && <p>{words.nothing}</p>
          )}
          {isWrong && shown && <p>{words.asBefore}</p>}
        </div>
        <Property {...code} label={words.write}>
          <textarea
            {...described(code)}
            ref={field}
            className="input formula-code"
            rows={2}
            maxLength={1000}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            value={math}
            onChange={({ target }) => setMath(target.value.replaceAll(/[\r\n]+/g, ' '))}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                void finish()
              } else if (event.key === 'Tab') goToGap(event)
            }}
          />
        </Property>
        <FormulaKeys id={id} onPress={press} />
        <Property {...say} label={words.aloud}>
          <textarea
            {...described(say)}
            className="input"
            rows={1}
            maxLength={400}
            value={reading}
            onChange={({ target }) =>
              setSaid(target.value.trim() ? { text: target.value, of: written } : undefined)
            }
          />
        </Property>
        {kind !== 'option' && (
          <EitherProperty
            id={`${id}-place`}
            label={words.place}
            names={[words.inTheSentence, words.inItsLine]}
            value={ownLine}
            onChange={setOwnLine}
          />
        )}
        <div className="format-box__foot">
          <button type="submit" className="button button--primary">
            {before ? words.change : words.put}
          </button>
          <button type="button" className="link-button" onClick={onDone}>
            {text.cancel}
          </button>
          {before && (
            <button
              type="button"
              className="link-button"
              onClick={() => {
                removeFormula()
                onDone()
              }}
            >
              {words.remove}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}

/** To fill one after another. Without more of them, it goes on as in any other field. */
function goToGap(event: KeyboardEvent<HTMLTextAreaElement>) {
  const { value, selectionStart: from, selectionEnd: to } = event.currentTarget
  const at = gapFrom({ text: value, from, to }, event.shiftKey)
  if (at === undefined) return
  event.preventDefault()
  event.currentTarget.setSelectionRange(at, at + gap.length)
}
