import { type Form, type Letter, mostLetters } from '@kaduforms/core'
import { useMemo } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { dataOf } from './datum-names.ts'
import { TextProperty } from './fields.tsx'
import { letterOf, placeOfLetter } from './history.ts'
import { ids } from './ids.ts'
import { nameOfLetter, statesFor, untitled } from './names.ts'
import { RichProperty, withMarks } from './rich-property.tsx'

const text = messages.edit.letters

/** In the middle, with «Letters»: the ones that there are, and who reads each one. */
export function LettersStage() {
  const { state, show, addLetter } = useEditor()
  const { form } = state
  const { letters = [] } = form
  return (
    <section className="editor__form" id={ids.form} aria-label={text.ofForm} tabIndex={-1}>
      <div className="page__head">
        <h2>{text.title}</h2>
        <p className="page__note">{text.whatFor}</p>
      </div>
      <div className="block block--short">
        {letters.length > 0 && (
          <ul>
            {letters.map((letter) => (
              <li key={letter.id} className="language language--two">
                <button
                  type="button"
                  className={`language__name ${untitled(letter.title)}`}
                  id={ids.pick(placeOfLetter(letter.id))}
                  onClick={() => show(placeOfLetter(letter.id))}
                >
                  {nameOfLetter(letter)}
                </button>
                <span className="language__state">{whoReads(form, letter)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="letters-foot">
          {letters.length < mostLetters ? (
            <button type="button" className="choices__add" onClick={addLetter}>
              <Icon name="plus" />
              {text.add}
            </button>
          ) : (
            <p className="prop__help">{text.noMore(mostLetters)}</p>
          )}
        </div>
      </div>
    </section>
  )
}

const whoReads = (form: Form, letter: Letter): string =>
  letter.onlyTeam ? text.readBy.team : text.readBy.person(statesFor(form, letter))

/** One of them, as a sheet where it is written. */
export function LetterStage() {
  const { state, writeLetter } = useEditor()
  const { form, selected } = state
  const id = letterOf(selected)
  const letter = form.letters?.find((each) => each.id === id)
  const data = useMemo(() => dataOf(form), [form])
  if (!letter) return null
  return (
    <section className="editor__form" id={ids.form} aria-label={text.ofForm} tabIndex={-1}>
      <div className="page__head">
        <h2 className={untitled(letter.title)}>{nameOfLetter(letter)}</h2>
        <p className="page__note">{whoReads(form, letter)}</p>
      </div>
      <div className="block block--short letter-edited">
        <TextProperty
          id={ids.letterTitle}
          label={text.titleLabel}
          value={letter.title}
          onChange={(title) => writeLetter(letter.id, { title }, 'title')}
        />
        <RichProperty
          id={ids.letterText}
          kind="long"
          label={text.textLabel}
          help={text.textHelp}
          rows={14}
          data={data}
          value={letter.text}
          marks={letter.format?.text}
          onChange={({ text: written, marks }) =>
            writeLetter(
              letter.id,
              { text: written || undefined, format: withMarks(letter.format, 'text', marks) },
              'text',
            )
          }
        />
      </div>
    </section>
  )
}
