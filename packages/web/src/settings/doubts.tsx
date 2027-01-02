import { Link } from 'react-router'
import { CheckProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Group, useSettings } from './group.tsx'

const text = messages.settings.doubts

/** Whether who is answering can ask something about the form. */
export function Doubts() {
  const { slug, takesDoubts, needsAccount, notified, doubts } = useManagedForm()
  const { status, set } = useSettings()
  const canReply = needsAccount || notified !== undefined
  return (
    <Group id="doubts" title={text.title} status={status}>
      <CheckProperty
        label={text.takes}
        help={needsAccount ? text.helpWithAccount : text.help}
        whyNot={canReply ? undefined : text.noEmail}
        isChecked={takesDoubts}
        onChange={(isChecked) => void set({ takesDoubts: isChecked })}
      />
      {doubts !== undefined && takesDoubts && canReply && (
        <p className="prop__help">
          {text.where}{' '}
          <Link to={`/manage/${slug}/doubts`}>{doubts > 0 ? text.seeWaiting(doubts) : text.see}</Link>
        </p>
      )}
    </Group>
  )
}
