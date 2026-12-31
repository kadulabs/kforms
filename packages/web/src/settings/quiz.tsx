import { CheckProperty, PickProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { isToPractise, whyNoPractice } from '../manage/practice.ts'
import { messages } from '../messages.ts'
import { Group, useSettings } from './group.tsx'

const text = messages.settings.quiz

/** What who answers a questionnaire knows of its score. */
export function Quiz() {
  const form = useManagedForm()
  const { told, isPractice } = form
  const { status, set } = useSettings()
  const whyNot = whyNoPractice(form)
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
      <p className="prop__help">{told === 'nothing' ? text.untold : text.byPerson}</p>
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
