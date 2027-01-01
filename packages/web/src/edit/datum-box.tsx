import { type Datum, simplified } from '@kaduforms/core'
import { useId, useState } from 'react'
import { messages } from '../messages.ts'
import type { DatumChoice, DatumGroup } from './datum-names.ts'
import { Box } from './rich-box.tsx'

const text = messages.edit.letters.data

interface Props {
  groups: DatumGroup[]
  onChoose: (datum: Datum) => void
  onDone: () => void
}

/** All that can be put in a letter, with a field to find it. With Enter, the first one that there is. */
export function DatumBox({ groups, onChoose, onDone }: Props) {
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
    <Box role="dialog" label={text.title} className="datum-box" onDone={onDone}>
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
