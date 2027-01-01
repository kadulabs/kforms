import { type Datum, type DatumWay, simplified } from '@kaduforms/core'
import { useId, useRef, useState } from 'react'
import { messages } from '../messages.ts'
import type { DatumChoice, DatumGroup, WayChoice } from './datum-names.ts'
import { PickProperty } from './fields.tsx'
import { Box } from './rich-box.tsx'

const text = messages.edit.letters.data
const { title: waysTitle } = messages.edit.letters.ways
const { gap: gapText } = messages.edit.letters

interface Props {
  /** In which one it goes, as it is written. */
  gap?: string | undefined
  groups: DatumGroup[]
  onChoose: (datum: Datum) => void
  onDone: () => void
}

/** All that can be put in a letter, with a field to find it. With Enter, the first one that there is. */
export function DatumBox({ gap, groups, onChoose, onDone }: Props) {
  const id = useId()
  const [search, setSearch] = useState('')
  const words = simplified(search).split(/\s+/).filter(Boolean)
  const isFound = ({ name }: DatumChoice) => words.every((word) => simplified(name).includes(word))
  const seen = groups
    .map((group) => ({ ...group, data: group.data.filter(isFound) }))
    .filter(({ data }) => data.length > 0)
  const choose = (datum: Datum) => {
    onChoose(datum)
    onDone()
  }
  const [first] = seen
  return (
    <Box
      role="dialog"
      label={gap === undefined ? text.title : gapText.title(gap)}
      className="datum-box"
      onDone={onDone}
    >
      <label className="visually-hidden" htmlFor={id}>
        {text.search}
      </label>
      <input
        id={id}
        className="input"
        type="search"
        placeholder={text.search}
        autoComplete="off"
        data-first
        value={search}
        onChange={({ target }) => setSearch(target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          if (first) choose(first.data[0]!.datum)
        }}
      />
      {first ? (
        <div className="pieces">
          {seen.map(({ title, data }) => (
            <div key={title}>
              <p className="pieces__title">{title}</p>
              <ul aria-label={title}>
                {data.map(({ datum, name, hint }) => (
                  <li key={JSON.stringify(datum)}>
                    <button type="button" className="piece" onClick={() => choose(datum)}>
                      <span className="piece__name">{name}</span>
                      {hint && <span className="piece__hint">{hint}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="prop__help" role="status">
          {text.nothing}
        </p>
      )}
    </Box>
  )
}

interface WayProps {
  /** Of the datum. */
  name: string
  ways: WayChoice[]
  chosen: DatumWay | undefined
  onChoose: (as: DatumWay | undefined) => void
  onDone: () => void
}

/** How a datum is written, each way with what would come out. With the mouse, to choose is to finish. */
export function WayBox({ name, ways, chosen, onChoose, onDone }: WayProps) {
  const id = useId()
  const isPressed = useRef(false)
  return (
    <Box
      role="dialog"
      label={waysTitle}
      className="datum-box"
      onDone={onDone}
      onKeyDown={(event) => {
        isPressed.current = false
        if (event.key !== 'Enter') return
        event.preventDefault()
        onDone()
      }}
    >
      <div role="presentation" onPointerDown={() => (isPressed.current = true)}>
        <PickProperty
          id={id}
          label={name}
          names={Object.fromEntries(ways.map(({ as = usual, title }) => [as, title])) as Record<Way, string>}
          descriptions={Object.fromEntries(ways.map(({ as = usual, sample }) => [as, sample]))}
          value={chosen ?? usual}
          onChange={(as) => {
            onChoose(as === usual ? undefined : as)
            if (isPressed.current) onDone()
          }}
        />
      </div>
    </Box>
  )
}
const usual = 'usual'
type Way = DatumWay | typeof usual
