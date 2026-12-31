import { CheckProperty, PickProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { isToPractise, whyNoPractice } from '../manage/practice.ts'
import { readsWithoutName } from '../manage/score-reach.ts'
import { messages } from '../messages.ts'
import { Group, useSettings } from './group.tsx'

const text = messages.settings.quiz

/** What who answers a questionnaire knows of its score. */
export function Quiz() {
  const form = useManagedForm()
  const { told, isToldLater, isPractice, emailQuestion } = form
  const { status, set } = useSettings()
  const whyNot = whyNoPractice(form)
  const reads = told !== 'nothing' && isToldLater ? readsWithoutName(form, emailQuestion) : undefined
  return (
    <Group id="quiz" title={text.title} status={status}>
      <PickProperty
        id="told"
        label={text.told}
        names={text.names}
        descriptions={text.descriptions}
        value={told}
        onChange={(chosen) => void set({ told: chosen })}
      />
      {told === 'nothing' ? (
        <p className="prop__help">{text.untold}</p>
      ) : (
        <PickProperty
          id="told-when"
          label={text.when.label}
          names={text.when.names}
          descriptions={text.when.descriptions}
          value={isToldLater ? 'later' : 'sent'}
          onChange={(chosen) => void set({ isToldLater: chosen === 'later' })}
        />
      )}
      {reads && <p className="notice notice--changed">{reads.says}</p>}
      <CheckProperty
        label={text.practice.name}
        help={text.practice.help}
        whyNot={whyNot && text.practice[whyNot]}
        isChecked={isPractice}
        onChange={(isChecked) => void set({ isPractice: isChecked })}
      />
      {isToPractise(form) && <p className="notice notice--changed">{text.practice.note}</p>}
    </Group>
  )
}
