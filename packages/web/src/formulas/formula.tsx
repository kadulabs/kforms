import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useDrawing } from './drawing.ts'

interface Props {
  /** In LaTeX. */
  math: string
  /** How it is read. It is also what is seen, until it is drawn and if it cannot be. */
  text: string
  ownLine?: boolean | undefined
  /** The signs that go just after it: they are never alone in the next line. */
  end?: string
}

export function Formula({ end = '', ...formula }: Props) {
  const isReady = useDrawing() !== undefined
  const [failed, setFailed] = useState<string>()
  if (!isReady || failed === formula.math) return formula.text + end
  const drawn = <Drawn {...formula} onFail={() => setFailed(formula.math)} />
  if (!end) return drawn
  return (
    <span className="formula-end">
      {drawn}
      {end}
    </span>
  )
}

function Drawn({ math, text, ownLine, onFail }: Omit<Props, 'end'> & { onFail: () => void }) {
  const { draw } = useDrawing()!
  const box = useRef<HTMLSpanElement>(null)
  const inside = useRef<HTMLSpanElement>(null)
  const [isWide, setIsWide] = useState(false)
  const fail = useEffectEvent(onFail)

  useLayoutEffect(() => {
    if (!draw(math, inside.current!, ownLine)) fail()
  }, [draw, math, ownLine])
  useLayoutEffect(() => {
    const element = box.current!
    const measure = () => setIsWide(element.scrollWidth > element.clientWidth + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    observer.observe(inside.current!)
    return () => observer.disconnect()
  }, [])

  // The one that is wider than its place moves sideways, also with the keyboard. Its name is what it says: another one would be read
  // instead of it in the name of the question.
  const moves = isWide && { role: 'group', tabIndex: 0, 'aria-label': text }
  return (
    <span ref={box} className={`formula${ownLine ? ' formula--line' : ''}`} {...moves}>
      <span ref={inside} className="formula__drawing" aria-hidden="true" />
      <span className="visually-hidden">{text}</span>
    </span>
  )
}
