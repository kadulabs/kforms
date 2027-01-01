import { canEdit, type ManagedForm, type ReleasedScores } from '@kaduforms/api'
import { useState } from 'react'
import { useRevalidator } from 'react-router'
import { releaseScores } from '../api.ts'
import { CheckProperty } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.release

/** Whether somebody can publish the scores, and not only correct. */
export const mayRelease = ({ role }: ManagedForm) => canEdit(role)

export interface Release {
  isReleased: boolean
  /** Of the submissions. */
  numbers: string[]
  /** The ones that are still to be corrected, if something has to be said of them. */
  pending?: number | undefined
  /** What was searched to find them. */
  search?: string | undefined
  /** How many can only be read with the link of the email, and how many cannot be read at all. */
  byLink?: number
  notRead?: number
}

interface Props extends Release {
  onDone: (said: string) => void
  onClose: () => void
}

/** To publish some scores, or to hide them again. */
export function ReleaseDialog(props: Props) {
  const { isReleased, numbers, pending = 0, search, byLink = 0, notRead = 0, onDone, onClose } = props
  const { slug, told, notified } = useManagedForm()
  const sendsEmail = notified !== undefined
  const { revalidate } = useRevalidator()
  const total = numbers.length
  const { ask, action, detail, done } = isReleased ? text.publish : text.hide
  const { tell } = text.publish
  const canTell = isReleased && sendsEmail && notRead < total
  const [isTold, setIsTold] = useState(canTell)
  const confirm = async () => {
    const release = { isReleased, numbers, ...(isTold && { isTold }) }
    const { changed, told: emails }: ReleasedScores = await releaseScores(slug, release)
    await revalidate()
    onDone(done(changed, emails))
    onClose()
  }
  return (
    <Confirm
      title={ask(total)}
      detail={[
        ...(notRead < total ? [detail(total, told)] : []),
        ...(notRead > 0 ? [text.publish.notRead(notRead, total, sendsEmail)] : []),
        ...(search ? [text.found(search, total)] : []),
        ...(isReleased && pending > 0 ? [text.publish.pending(pending)] : []),
      ].join(' ')}
      action={action(total)}
      onConfirm={confirm}
      onClose={onClose}
    >
      {canTell && (
        <CheckProperty
          label={tell.name}
          help={!isTold && byLink > 0 ? tell.only(byLink, total) : tell.help}
          isChecked={isTold}
          onChange={setIsTold}
        />
      )}
    </Confirm>
  )
}
