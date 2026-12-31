import type { ManagedForm } from '@kaduforms/api'
import { CheckProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Group, useSettings } from './group.tsx'
import { MessageProperty } from './message-property.tsx'

const text = messages.settings.finish

/** What happens after sending it. */
export function Finish() {
  const form = useManagedForm()
  const { status, set } = useSettings()
  const { finalMessage, finalMessageIn, offersAnother, sendsCopy, needsAccount, isOnce } = form
  return (
    <Group id="finish" title={text.title} status={status}>
      <MessageProperty
        id="final-message"
        label={text.message}
        help={text.messageHelp}
        value={finalMessage}
        inLanguages={finalMessageIn}
        onChange={(message) => set({ finalMessage: message })}
        onTranslate={(messageIn) => set({ finalMessageIn: messageIn })}
      />
      <div className="options">
        <CheckProperty
          label={text.another}
          whyNot={needsAccount && isOnce ? text.notAnother : undefined}
          isChecked={offersAnother}
          onChange={(isChecked) => void set({ offersAnother: isChecked })}
        />
        <CheckProperty
          label={text.copy}
          help={text.copyDetail}
          whyNot={whyNotCopy(form)}
          isChecked={sendsCopy}
          onChange={(isChecked) => void set({ sendsCopy: isChecked })}
        />
      </div>
    </Group>
  )
}

function whyNotCopy({ needsAccount, isAnonymous, notified }: ManagedForm) {
  if (notified === undefined) return text.noEmail
  if (!needsAccount) return text.noAccount
  return isAnonymous ? text.anonymous : undefined
}
