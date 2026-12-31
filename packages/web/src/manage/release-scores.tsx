import type { ManagedForm, ReleasedScores } from '@kforms/api'
import { useRevalidator } from 'react-router'
import { releaseScores } from '../api.ts'
import { messages } from '../messages.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.release

/** Whether somebody can publish the scores, and not only correct. */
export const mayRelease = ({ role }: ManagedForm) => role !== 'viewer'

export interface Release {
  isReleased: boolean
  /** Of the submissions. */
  numbers: string[]
  /** The ones that are still to be corrected, if something has to be said of them. */
  pending?: number | undefined
  /** What was searched to find them. */
  search?: string | undefined
}

interface Props extends Release {
  onDone: (said: string) => void
  onClose: () => void
}

/** To publish some scores, or to hide them again. */
export function ReleaseDialog({ isReleased, numbers, pending = 0, search, onDone, onClose }: Props) {
  const { slug, told } = useManagedForm()
  const { revalidate } = useRevalidator()
  const total = numbers.length
  const { ask, action, detail, done } = isReleased ? text.publish : text.hide
  const confirm = async () => {
    const { changed }: ReleasedScores = await releaseScores(slug, { isReleased, numbers })
    await revalidate()
    onDone(done(changed))
    onClose()
  }
  return (
    <Confirm
      title={ask(total)}
      detail={[
        detail(total, told),
        ...(search ? [text.found(search, total)] : []),
        ...(isReleased && pending > 0 ? [text.publish.pending(pending)] : []),
      ].join(' ')}
      action={action(total)}
      onConfirm={confirm}
      onClose={onClose}
    />
  )
}
