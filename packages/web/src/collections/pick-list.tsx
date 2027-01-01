import { simplified } from '@kaduforms/core'
import { useId, useState } from 'react'
import { OptionText } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

/** With these, or fewer, there is no need to look for one. */
const fewItems = 8

interface Item {
  id: string
  name: string
  description?: string | undefined
}

interface Props {
  label: string
  items: Item[]
  marked: string[]
  onChange: (marked: string[]) => void
  find: { label: string; none: string }
  /** What the buttons that do it with all of the ones that are seen say. Without them, one by one. */
  all?: { mark: string; unmark: string }
  problem: string | undefined
}

/** To mark one or several. What is not seen because something is looked for is still marked. */
export function PickList({ label, items, marked, onChange, find, all, problem }: Props) {
  const id = useId()
  const [search, setSearch] = useState('')
  const found = items.filter(({ name }) => simplified(name).includes(simplified(search)))
  const others = marked.filter((other) => !found.some((item) => item.id === other))
  return (
    <>
      {items.length > fewItems && (
        <div className="search picklist__find">
          <Icon name="search" />
          <input
            className="input"
            type="search"
            aria-label={find.label}
            placeholder={find.label}
            autoComplete="off"
            maxLength={200}
            value={search}
            onChange={({ target }) => setSearch(target.value)}
            // It would do what the dialog does.
            onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
          />
        </div>
      )}
      {all && (
        <div className="picklist__all">
          <button
            type="button"
            className="link-button"
            onClick={() => onChange([...others, ...found.map((item) => item.id)])}
          >
            {all.mark}
          </button>
          <button type="button" className="link-button" onClick={() => onChange(others)}>
            {all.unmark}
          </button>
        </div>
      )}
      <fieldset className="picklist" aria-describedby={problem && id}>
        <legend className="visually-hidden">{label}</legend>
        {found.map(({ id: one, name, description }) => (
          <label key={one} className="option">
            <input
              className="option__mark"
              type="checkbox"
              checked={marked.includes(one)}
              onChange={({ target }) =>
                onChange(target.checked ? [...marked, one] : marked.filter((other) => other !== one))
              }
            />
            <OptionText name={name} description={description} />
          </label>
        ))}
        {found.length === 0 && <p className="picklist__none">{find.none}</p>}
      </fieldset>
      <div role="alert">{problem && <Problem id={id} text={problem} />}</div>
    </>
  )
}

/** What is wrong, under its field. */
export const Problem = ({ id, text }: { id: string; text: string }) => (
  <p className="question__error" id={id}>
    <Icon name="alert" />
    <span>
      <span className="visually-hidden">{messages.fill.error}</span> {text}
    </span>
  </p>
)
