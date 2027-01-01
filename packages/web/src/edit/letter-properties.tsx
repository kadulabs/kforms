import { dataIn, emailQuestionOf, type Letter, statesToPut, teamQuestionsOf } from '@kaduforms/core'
import { useManagedForm } from '../manage/form-layout.tsx'
import { knowsWho } from '../manage/knows-who.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { CheckProperty } from './fields.tsx'
import { letterOf } from './history.ts'
import { ids } from './ids.ts'
import { nameOf, statesFor } from './names.ts'
import { StatesPicker } from './states-picker.tsx'

const text = messages.edit.letters

/** On the right, with «Letters». */
export const LettersProperties = () => (
  <>
    {text.howItWorks.map((each) => (
      <p key={each} className="prop__help">
        {each}
      </p>
    ))}
  </>
)

/** On the right, with one of them: who reads it and when. */
export function LetterProperties() {
  const { state, writeLetter, removeLetter } = useEditor()
  const { form, selected } = state
  const id = letterOf(selected)
  const letter = form.letters?.find((each) => each.id === id)
  if (!letter) return null
  return (
    <>
      <CheckProperty
        id={ids.firstProperty}
        label={text.forPerson}
        help={text.forPersonHelp(statesFor(form, letter))}
        isChecked={!letter.onlyTeam}
        onChange={(isForPerson) => writeLetter(letter.id, { onlyTeam: !isForPerson || undefined })}
      />
      {!letter.onlyTeam && (
        <>
          {statesToPut(form).length > 0 && (
            <StatesPicker
              legend={text.states}
              help={text.statesHelp}
              chosen={letter.forStates}
              onChange={(forStates) => writeLetter(letter.id, { forStates })}
            />
          )}
          <Untold letter={letter} />
        </>
      )}
      <Unknown letter={letter} />
      <div className="props__own">
        <button type="button" className="choices__add" onClick={() => removeLetter(letter.id)}>
          <Icon name="remove" />
          {text.remove}
        </button>
      </div>
    </>
  )
}

/** What is never known of who answers, and then is never written. */
function Unknown({ letter }: { letter: Letter }) {
  const { form } = useEditor().state
  const managed = useManagedForm()
  if (knowsWho(managed)) return null
  const data = dataIn(letter).flatMap((datum) => ('submission' in datum ? [datum.submission] : []))
  const unknown = (['person', 'email'] as const).filter(
    (name) => data.includes(name) && !(name === 'email' && emailQuestionOf(form)),
  )
  if (unknown.length === 0) return null
  const names = unknown.map((name) => text.data.names[name].name)
  return (
    <p className="props__line">
      <Icon name="alert" />
      <span>{text.unknown(names, managed.isAnonymous)}</span>
    </p>
  )
}

/** What the unit fills in and is not for who has sent it, but is read here. */
function Untold({ letter }: { letter: Letter }) {
  const { form } = useEditor().state
  const data = dataIn(letter).flatMap((datum) => ('question' in datum ? [datum.question] : []))
  const untold = teamQuestionsOf(form).filter(({ id, told }) => !told && data.includes(id))
  if (untold.length === 0) return null
  return (
    <p className="props__line">
      <Icon name="alert" />
      <span>{text.untold(untold.map((part) => nameOf({ kind: 'question', part })))}</span>
    </p>
  )
}
