import { statesToPut } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { useEditor } from './context.ts'
import { OptionText } from './fields.tsx'
import { ids } from './ids.ts'
import { nameOfState } from './names.ts'

interface Props {
  legend: string
  help: string
  chosen: string[] | undefined
  onChange: (chosen: string[] | undefined) => void
}

/** The states of a request for which something is. Also the ones that are not there any more, to take them away. */
export function StatesPicker({ legend, help, chosen = [], onChange }: Props) {
  const { form } = useEditor().state
  const states = statesToPut(form)
  const known = states.map((each) => ({ id: each.id, name: nameOfState(form, each) }))
  const gone = chosen.filter((each) => !states.some((other) => other.id === each))
  const all = [...known, ...gone.map((id) => ({ id, name: messages.edit.properties.team.stateGone }))]
  const choose = (one: string, isChosen: boolean) => {
    const next = all.map(({ id }) => id).filter((id) => (id === one ? isChosen : chosen.includes(id)))
    onChange(next.length > 0 ? next : undefined)
  }
  return (
    <fieldset className="prop" aria-describedby={`${ids.forStates}-help`}>
      <legend className="question__label">{legend}</legend>
      <div className="options">
        {all.map(({ id, name }, index) => (
          <label key={id} className="option">
            <input
              id={index === 0 ? ids.forStates : undefined}
              className="option__mark"
              type="checkbox"
              checked={chosen.includes(id)}
              onChange={({ target }) => choose(id, target.checked)}
            />
            <OptionText name={name} />
          </label>
        ))}
      </div>
      <p className="prop__help" id={`${ids.forStates}-help`}>
        {help}
      </p>
    </fieldset>
  )
}
