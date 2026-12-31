import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { useAloud } from './speech.ts'

/** How much it moves with each key, in heights of the band. */
const steps: Record<string, number> = { ArrowUp: -0.2, ArrowDown: 0.2, PageUp: -1, PageDown: 1 }

/** Some lines in full sight, and the rest dimmed. It is over the page, but what is pressed is what is under it. */
export function ReadingLine() {
  const { reading: text } = useWords()
  const band = useRef<HTMLDivElement>(null)
  /** Where its first line is, from the top of the window. Nothing until it is moved. */
  const [at, setAt] = useState<number>()
  const aloud = useAloud()

  useEffect(() => {
    let isPressing = false
    let isDragging = false
    const height = () => band.current!.offsetHeight
    const onPointer = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return
      if (event.type === 'pointerdown') {
        isPressing = true
        isDragging = event.target.closest('.reading-line__handle') !== null
      }
      // The line does not go over what is at the side.
      if (event.target.closest('.layout__side')) return
      // With a finger, to move is to scroll: the page passes under the line.
      if (event.type === 'pointerdown' || event.pointerType !== 'touch' || isDragging)
        setAt(inWindow(event.clientY - height() / 2, height()))
    }
    const onRelease = () => {
      isPressing = false
      isDragging = false
    }
    const onFocus = ({ target }: FocusEvent) => {
      // While something is pressed, the line is already there. The rest is the keyboard, or the page itself.
      if (isPressing || !(target instanceof Element) || !target.closest('main')) return
      // Once the page has moved to show it.
      requestAnimationFrame(() => band.current && setAt(placeOf(target, height())))
    }
    document.addEventListener('pointermove', onPointer)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('pointerup', onRelease)
    document.addEventListener('pointercancel', onRelease)
    document.addEventListener('focusin', onFocus)
    return () => {
      document.removeEventListener('pointermove', onPointer)
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('pointerup', onRelease)
      document.removeEventListener('pointercancel', onRelease)
      document.removeEventListener('focusin', onFocus)
    }
  }, [])

  // It goes with the voice.
  useEffect(() => {
    const question = aloud?.question && document.querySelector('.question--aloud')
    if (question) setAt(placeOf(question, band.current!.offsetHeight))
  }, [aloud])

  const move = (event: KeyboardEvent) => {
    const { offsetHeight: height, offsetTop: now } = band.current!
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? Infinity
          : event.key in steps
            ? now + steps[event.key]! * height
            : undefined
    if (next === undefined) return
    event.preventDefault()
    setAt(inWindow(next, height))
  }
  return (
    <div className="reading-line">
      <div
        className="reading-line__band"
        ref={band}
        style={at === undefined ? undefined : ({ '--reading-line-at': `${at}px` } as CSSProperties)}
      >
        <button
          type="button"
          className="reading-line__handle"
          role="slider"
          aria-label={text.moveLine}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={at === undefined ? 40 : Math.round((at / innerHeight) * 100)}
          onKeyDown={move}
        >
          <Icon name="move" />
        </button>
      </div>
    </div>
  )
}

const inWindow = (top: number, height: number) => Math.round(Math.max(0, Math.min(top, innerHeight - height)))

/** All the question if it fits. If not, the part of it that has the focus, or its first lines. */
function placeOf(element: Element, height: number): number {
  const question = element.closest('.question') ?? element
  const { top, height: all } = question.getBoundingClientRect()
  if (all > height && question !== element) {
    const part = (element.closest('.option') ?? element).getBoundingClientRect()
    return inWindow(part.top + (part.height - height) / 2, height)
  }
  return inWindow(all > height ? top : top + (all - height) / 2, height)
}
