import { canEdit, type ManagedSubmission } from '@kaduforms/api'
import { useRef, useState } from 'react'
import { useRevalidator } from 'react-router'
import { sendNotice } from '../api.ts'
import { useSendsEmail } from '../invite/invite-block.tsx'
import { messages } from '../messages.ts'
import { longDate } from '../when.ts'
import { useManagedForm } from './form-layout.tsx'

const text = messages.deliveries.notice

const saidOf = (notice: Props['notice']) => {
  if (!notice) return text.never
  const { state, sentAt, failure } = notice
  if (failure) return text.failed(messages.invitations.failures[failure])
  return state === 'sent' && sentAt ? text.sent(longDate(new Date(sentAt))) : text.waiting
}

interface Props {
  number: string
  notice: ManagedSubmission['notice'] | undefined
}

/** Whether its person has been told by email that there is something for it, and the button to do it. */
export function Told({ number, notice }: Props) {
  const { slug, state, role } = useManagedForm()
  const sendsEmail = useSendsEmail()
  const { revalidate } = useRevalidator()
  const line = useRef<HTMLSpanElement>(null)
  const [status, setStatus] = useState<'doing' | 'failed' | 'too_many'>()
  const canTell = sendsEmail && state === 'delivered' && canEdit(role) && notice?.state !== 'waiting'
  if (!notice && !canTell) return null
  const tell = async () => {
    if (status === 'doing') return
    setStatus('doing')
    const done = await sendNotice(slug, number).catch(() => 'failed' as const)
    // What was pressed is no longer there.
    line.current?.focus()
    await revalidate()
    setStatus(done === 'sent' ? undefined : done)
  }
  const wrong = { failed: messages.confirm.failed, too_many: text.tooMany }
  return (
    <p className="submission-who">
      <span ref={line} role="status" tabIndex={-1}>
        {status && status !== 'doing' ? wrong[status] : saidOf(notice)}
      </span>
      {canTell && (
        <>
          {' '}
          <button
            type="button"
            className="link-button"
            aria-disabled={status === 'doing' || undefined}
            onClick={() => void tell()}
          >
            {notice ? (notice.failure ? messages.invitations.again : text.again) : text.tell}
          </button>
        </>
      )}
    </p>
  )
}
