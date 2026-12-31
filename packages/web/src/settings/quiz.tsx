import { PickProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Group, useSettings } from './group.tsx'

const text = messages.settings.quiz

/** What who answers a questionnaire knows of its score. */
export function Quiz() {
  const { told } = useManagedForm()
  const { status, set } = useSettings()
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
    </Group>
  )
}
