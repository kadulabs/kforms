import { mostPlaces, type Option, type Question, teamQuestionsOf } from '@kaduforms/core'
import { useState } from 'react'
import { messages } from '../messages.ts'
import { useEditor } from './context.ts'
import { CheckProperty, NumberProperty, useNumber } from './fields.tsx'
import { ids } from './ids.ts'

const text = messages.edit.places
/** To begin with. Almost always it is another number, but so it is seen at once what it does. */
const usual = 20

/** The places of all the options, if all of them have the same. */
export function commonPlaces(options: Option[]): number | undefined {
  const all = new Set(ownOptions(options).map(({ places }) => places))
  return all.size === 1 ? [...all][0] : undefined
}
/** «None of the above» can always be chosen. */
const ownOptions = (options: Option[]) => options.filter(({ above }) => !above)
const withPlaces = ({ places: _places, ...option }: Option, places: number | undefined): Option =>
  places === undefined ? option : { ...option, places }

interface Props {
  question: Extract<Question, { type: 'choice' | 'choices' }>
  onChange: (options: Option[], field?: string) => void
}

/** In the properties: how many people can choose each option. */
export function PlacesProperty({ question: { id, options, expected }, onChange }: Props) {
  const { form } = useEditor().state
  const own = ownOptions(options)
  /** The only number has just been erased, to write another one. */
  const [isErased, setIsErased] = useState(false)
  // The unit is not limited when it fills in something.
  if (teamQuestionsOf(form).some((each) => each.id === id)) return null
  // There is only one of each.
  if (expected === 'once') return null
  const isLimited = isErased || own.some(({ places }) => places !== undefined)
  const toAll = (places: number | undefined) =>
    options.map((option) => (option.above ? option : withPlaces(option, places)))
  const write = (next: Option[], places: number | undefined, field: string) => {
    setIsErased(places === undefined)
    onChange(next, field)
  }
  return (
    <>
      <CheckProperty
        label={text.title}
        help={text.titleHelp}
        whyNot={own.length === 0 ? text.noOptions : undefined}
        isChecked={isLimited}
        onChange={(isChecked) => {
          setIsErased(false)
          onChange(toAll(isChecked ? usual : undefined))
        }}
      />
      {isLimited && (
        <div className="prop__more" role="group" aria-label={text.title}>
          <div className="prop--short">
            <NumberProperty
              id={ids.places}
              label={text.each}
              value={commonPlaces(options)}
              min={1}
              max={mostPlaces}
              onChange={(places) => write(toAll(places), places, 'places')}
            />
          </div>
          <ul className="room">
            {own.map((option, index) => (
              <PlacesOf
                key={option.id}
                option={option}
                name={option.label.trim() || messages.edit.properties.question.options.one(index + 1)}
                onChange={(places) =>
                  write(
                    options.map((each) => (each.id === option.id ? withPlaces(each, places) : each)),
                    places,
                    `${option.id} places`,
                  )
                }
              />
            ))}
          </ul>
          <p className="prop__help">{text.help}</p>
        </div>
      )}
    </>
  )
}

interface PlacesOfProps {
  option: Option
  name: string
  onChange: (places: number | undefined) => void
}

function PlacesOf({ option: { id, places }, name, onChange }: PlacesOfProps) {
  const { input, problem } = useNumber({ value: places, min: 1, max: mostPlaces, onChange })
  const field = ids.placesOf(id)
  return (
    <li className="room__one">
      <label htmlFor={field}>{name}</label>
      <input
        {...input}
        id={field}
        placeholder={text.noLimit}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem && `${field}-problem`}
      />
      {problem && (
        <p className="question__error" id={`${field}-problem`}>
          {problem}
        </p>
      )}
    </li>
  )
}
