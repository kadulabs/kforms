import { CheckProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Group, useSettings } from './group.tsx'

const text = messages.settings.request

/** What who sends a request can do with it. */
export function Request() {
  const { allowsWithdrawal, needsAccount, isOnce, isAnonymous } = useManagedForm()
  const { status, set } = useSettings()
  const isOnlyOne = needsAccount && isOnce
  return (
    <Group id="request" title={text.title} status={status}>
      <CheckProperty
        label={text.withdrawal}
        help={isOnlyOne ? `${text.help} ${isAnonymous ? text.notAgain : text.again}` : text.help}
        isChecked={allowsWithdrawal}
        onChange={(isChecked) => void set({ allowsWithdrawal: isChecked })}
      />
    </Group>
  )
}
