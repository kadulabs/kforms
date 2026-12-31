import { type CSSProperties, type PointerEvent, useRef, useState } from 'react'
import { useWords } from '../words/reading-in.tsx'
import { RichText } from './rich-text.tsx'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { type Ranking as RankingQuestion, orderIn } from './written.ts'

interface Props {
  question: RankingQuestion
  id: string
  /** What there is in the field. */
  value: unknown
  /** `null` is not to have put them in order. */
  onChange: (order: string[] | null) => void
}

/** The one that is being dragged, in pixels from the top of the list. */
interface Dragged {
  option: string
  /** Where it would be left. */
  place: number
  at: number
  height: number
  /** From its top to where it was taken. */
  taken: number
}

/** Some options to put in order: with the buttons of each one, or dragging it from its handle. */
export function Ranking({ question, id, value, onChange }: Props) {
  const words = useWords()
  const text = words.fill.ranking
  const list = useRef<HTMLOListElement>(null)
  const [dragged, setDragged] = useState<Dragged>()
  const [said, setSaid] = useState('')
  const sorted = orderIn(question, value)
  const order = sorted ?? question.options.map((option) => option.id)
  const next = dragged ? withPlace(order, dragged.option, dragged.place) : order
  const isSorted = sorted !== undefined || dragged !== undefined

  const labelOf = (option: string) => question.options.find((each) => each.id === option)!.label
  const leave = (option: string, place: number) => {
    onChange(withPlace(order, option, place))
    setSaid(text.placed(labelOf(option), place + 1, order.length))
  }

  const take = (event: PointerEvent<HTMLElement>, option: string) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const item = event.currentTarget.closest('li')!.getBoundingClientRect()
    setDragged({
      option,
      place: order.indexOf(option),
      at: item.top - list.current!.getBoundingClientRect().top,
      height: item.height,
      taken: event.clientY - item.top,
    })
  }
  const drag = ({ clientY }: PointerEvent) => {
    if (!dragged) return
    const { top, height } = list.current!.getBoundingClientRect()
    const at = Math.max(0, Math.min(height - dragged.height, clientY - dragged.taken - top))
    // Another one moves when an edge of this one goes over the middle of it. With the middles, a big one could never be the first.
    const place = [...list.current!.querySelectorAll('[data-rest]')].filter((other, index) => {
      const box = other.getBoundingClientRect()
      const middle = box.top + box.height / 2 - top
      return index < dragged.place ? middle <= at : middle < at + dragged.height
    }).length
    setDragged({ ...dragged, at, place })
  }
  const drop = () => {
    setDragged(undefined)
    if (dragged && dragged.place !== order.indexOf(dragged.option)) leave(dragged.option, dragged.place)
  }

  return (
    <>
      <p className="visually-hidden" role="status">
        {said}
      </p>
      <p className="rank__state">
        <span>
          {isSorted && <Icon name="check" />}
          {isSorted ? text.sorted : text.unsorted}
        </span>
        <button
          type="button"
          className="link-button"
          // The summary of the errors goes to it.
          id={id}
          onClick={() => {
            onChange(sorted ? null : order)
            setSaid(sorted ? text.unsorted : text.sorted)
          }}
        >
          {isSorted ? text.undo : text.accept}
        </button>
      </p>
      <ol className={`rank${isSorted ? '' : ' rank--unsorted'}`} ref={list}>
        {order.map((option, index) => {
          const { label, description, format } = question.options.find((each) => each.id === option)!
          const isDragged = option === dragged?.option
          const place = next.indexOf(option)
          return (
            <li
              key={option}
              className={`rank__item${isDragged ? ' rank__item--dragged' : ''}`}
              data-rest={isDragged ? undefined : ''}
              // While one is dragged they only move to the eye: if its element moved, it would be dropped.
              style={dragged && ({ order: place, '--rank-at': `${dragged.at}px` } as CSSProperties)}
            >
              <span
                className="rank__grip"
                onPointerDown={(event) => take(event, option)}
                onPointerMove={drag}
                onPointerUp={drop}
                onPointerCancel={() => setDragged(undefined)}
              >
                <Icon name="grip" />
              </span>
              <span className="rank__place">
                {isSorted ? place + 1 : <span className="visually-hidden">{text.noPlace}</span>}
              </span>
              <span className="rank__name">
                <RichText text={label} marks={format?.label} />
                {description && (
                  <span className="option__description">
                    <RichText text={description} marks={format?.description} />
                  </span>
                )}
              </span>
              <span className="rank__buttons">
                <IconButton
                  icon="up"
                  label={text.up}
                  longLabel={`${text.up} ${words.quoted(label)}`}
                  isDisabled={index === 0}
                  onPress={() => leave(option, index - 1)}
                />
                <IconButton
                  icon="down"
                  label={text.down}
                  longLabel={`${text.down} ${words.quoted(label)}`}
                  isDisabled={index === order.length - 1}
                  onPress={() => leave(option, index + 1)}
                />
              </span>
            </li>
          )
        })}
        {dragged && (
          <li
            className="rank__gap"
            aria-hidden="true"
            style={{ order: dragged.place, blockSize: dragged.height }}
          />
        )}
      </ol>
    </>
  )
}

/** The same ones, with one of them in another place. */
function withPlace(order: string[], option: string, place: number): string[] {
  return order.filter((each) => each !== option).toSpliced(place, 0, option)
}
