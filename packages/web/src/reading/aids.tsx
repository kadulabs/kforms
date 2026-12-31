import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Mark } from '../fill/question.tsx'
import { useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import { Icon } from '../pages/parts.tsx'
import { asItWas, choose, grounds, sizes, useChoice } from './choice.ts'
import { hush, useCanSpeak } from './speech.ts'

/** How somebody wants to read this form and the others. It is seen at once. */
export function ReadingAids({ language }: { language: string }) {
  const { reading: text } = useWords()
  const [isOpen, setIsOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const { size, ground } = useChoice()
  const canSpeak = useCanSpeak(language)
  useEffect(() => {
    if (!isOpen) return
    const onKey = ({ key }: KeyboardEvent) => {
      if (key !== 'Escape') return
      setIsOpen(false)
      button.current?.focus()
    }
    // In a phone, the panel and the keyboard would leave nothing to see.
    const onFocus = ({ target }: FocusEvent) => {
      if ((target as Element).matches('main .input') && !matchMedia('(min-width: 60em)').matches)
        setIsOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('focusin', onFocus)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('focusin', onFocus)
    }
  }, [isOpen])
  return (
    <div className="reading">
      <button
        ref={button}
        type="button"
        className="link-button reading__button"
        aria-expanded={isOpen}
        aria-controls="reading"
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="reading" />
        <span className="reading__name">{text.title}</span>
        <Icon name="menu" />
      </button>
      <section className="reading__panel" id="reading" aria-label={text.title} hidden={!isOpen}>
        <div className="reading__head">
          <h2>{text.title}</h2>
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setIsOpen(false)
              button.current?.focus()
            }}
          >
            {text.close}
          </button>
        </div>
        <Picks
          id="reading-size"
          title={text.size}
          names={sizes}
          chosen={size}
          onChoose={(next) => choose({ size: next })}
        >
          {(name) => (
            <>
              <span aria-hidden="true">A</span>
              <span className="visually-hidden">{text.sizes[name]}</span>
            </>
          )}
        </Picks>
        <Picks
          id="reading-ground"
          title={text.ground}
          names={grounds}
          chosen={ground}
          onChoose={(next) => choose({ ground: next })}
        >
          {(name) => <span>{text.grounds[name]}</span>}
        </Picks>
        <div className="reading__checks">
          <Check name="isSpaced" />
          <Check name="hasLine" />
          {canSpeak && <Check name="hasVoice" />}
        </div>
        <button
          type="button"
          className="link-button reading__reset"
          onClick={() => {
            hush()
            choose(asItWas)
          }}
        >
          {text.asItWas}
        </button>
        <p className="reading__note">{text.note}</p>
      </section>
    </div>
  )
}

interface PicksProps<Name extends string> {
  id: string
  title: string
  names: readonly Name[]
  chosen: Name
  onChoose: (name: Name) => void
  /** What is seen in each one. */
  children: (name: Name) => ReactNode
}

/** One of a few, side by side. */
const Picks = <Name extends string>({ id, title, names, chosen, onChoose, children }: PicksProps<Name>) => (
  <div className="picks" role="radiogroup" aria-labelledby={id}>
    <p className="picks__name" id={id}>
      {title}
    </p>
    <div className="picks__items">
      {names.map((name) => (
        <label key={name} className={`picks__item picks__item--${name}`}>
          <input
            className="visually-hidden"
            type="radio"
            name={id}
            checked={name === chosen}
            onChange={() => onChoose(name)}
          />
          {children(name)}
        </label>
      ))}
    </div>
  </div>
)

function Check({ name }: { name: keyof Words['reading']['checks'] }) {
  const { name: label, detail } = useWords().reading.checks[name]
  return (
    <Mark
      type="checkbox"
      name={`reading-${name}`}
      id={`reading-${name}`}
      label={label}
      description={detail}
      checked={useChoice()[name]}
      onChange={(isChecked) => {
        if (name === 'hasVoice') hush()
        choose({ [name]: isChecked })
      }}
    />
  )
}
