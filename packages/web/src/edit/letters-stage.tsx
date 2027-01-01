import { type Form, type Letter, mostLetters } from '@kaduforms/core'
import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { DocumentField } from '../document/document-field.tsx'
import type { FoundLetter } from '../document/letter.ts'
import { readLetter } from '../document/read-document.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { knowsWho } from '../manage/knows-who.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Switch } from '../pages/switch.tsx'
import { useEditor } from './context.ts'
import { dataOf } from './datum-names.ts'
import { TextProperty } from './fields.tsx'
import { letterOf, placeOfLetter } from './history.ts'
import { ids } from './ids.ts'
import { LetterPreview } from './letter-preview.tsx'
import { nameOfLetter, statesFor, untitled } from './names.ts'
import { RichProperty, withMarks } from './rich-property.tsx'
import { countRoom } from './room.ts'

const text = messages.edit.letters

/** In the middle, with «Letters»: the ones that there are, and who reads each one. */
export function LettersStage() {
  const { state, show, addLetter, addReceipt } = useEditor()
  const managed = useManagedForm()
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
            <>
              <button type="button" className="choices__add" onClick={() => addLetter()}>
                <Icon name="plus" />
                {text.add}
              </button>
              {/* Nobody sends it: there is nothing to give a receipt of. */}
              {!managed.isDelivered && (
                <button type="button" className="choices__add" onClick={() => addReceipt(knowsWho(managed))}>
                  <Icon name="plus" />
                  {text.addReceipt}
                </button>
              )}
            </>
          ) : (
            <p className="prop__help">{text.noMore(mostLetters)}</p>
          )}
        </div>
      </div>
      {letters.length < mostLetters && <FromDocument />}
    </section>
  )
}

/** One that somebody already has: what it says, with the data in its gaps. */
function FromDocument() {
  const { state, addLetter } = useEditor()
  const [found, setFound] = useState<FoundLetter>()
  // While it was being read, the form can have changed.
  const add = useEffectEvent(({ letter, data }: FoundLetter) =>
    addLetter(letter, text.fromDocument.done(data, countRoom(letter.text ?? ''))),
  )
  useEffect(() => {
    if (found) add(found)
  }, [found])
  return (
    <DocumentField
      title={text.fromDocument.title}
      limits={text.fromDocument.limits}
      onRead={async (file, options) => {
        const result = await readLetter(file, state.form, options)
        if ('problem' in result) return messages.fromDocument.problems[result.problem]
        if (!options.signal.aborted) setFound(result)
      }}
    />
  )
}

const whoReads = (form: Form, letter: Letter): string =>
  letter.onlyTeam ? text.readBy.team : text.readBy.person(statesFor(form, letter))

/** One of them: where it is written, or as it will be read. */
export function LetterStage() {
  const { form, selected } = useEditor().state
  const [isRead, setIsRead] = useState(false)
  const id = letterOf(selected)
  const letter = form.letters?.find((each) => each.id === id)
  if (!letter) return null
  return (
    <section className="editor__form editor__letter" id={ids.form} aria-label={text.ofForm} tabIndex={-1}>
      <div className="letter-bar">
        <Switch
          label={text.preview.seeAs}
          chosen={isRead ? 'read' : 'write'}
          options={[
            { name: 'write', label: text.preview.write, icon: 'pencil' },
            { name: 'read', label: text.preview.read, icon: 'sheet' },
          ]}
          onChange={(name) => setIsRead(name === 'read')}
        />
      </div>
      <div className="page__head">
        <h2 className={untitled(letter.title)}>{nameOfLetter(letter)}</h2>
        <p className="page__note">{whoReads(form, letter)}</p>
      </div>
      {isRead ? <LetterPreview letter={letter} /> : <LetterWriting letter={letter} />}
    </section>
  )
}

function LetterWriting({ letter }: { letter: Letter }) {
  const { state, writeLetter } = useEditor()
  const { form } = state
  const data = useMemo(() => dataOf(form), [form])
  return (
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
        passages={letter.passages}
        onChange={({ text: written, marks, passages }) =>
          writeLetter(
            letter.id,
            { text: written || undefined, format: withMarks(letter.format, 'text', marks), passages },
            'text',
          )
        }
      />
    </div>
  )
}
