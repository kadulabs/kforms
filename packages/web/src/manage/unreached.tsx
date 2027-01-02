import { canEdit, type SubmissionTable } from '@kaduforms/api'
import { useState } from 'react'
import { Link, useRevalidator } from 'react-router'
import { forgetNotices, sendNotices } from '../api.ts'
import { messages } from '../messages.ts'
import { useManagedForm } from './form-layout.tsx'
import type { Notice } from './notice-line.tsx'

const { unreached: text, untold } = messages.deliveries

interface Props extends NonNullable<SubmissionTable['unreached']> {
  say: (notice: Notice | undefined) => void
}

/** The ones whose person could not be told by email that there is something for it. */
export function Unreached({ total, first, say }: Props) {
  const { slug, state, role } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [isDoing, setIsDoing] = useState(false)
  const act = async (run: () => Promise<Notice | undefined>) => {
    if (isDoing) return
    setIsDoing(true)
    const said = await run().catch(() => ({ text: messages.confirm.failed, isProblem: true }))
    await revalidate()
    setIsDoing(false)
    say(said)
  }
  const again = async () =>
    (await sendNotices(slug, 'failed')) === 'sent'
      ? { text: untold.sent }
      : { text: untold.tooMany, isProblem: true }
  const forget = async () => {
    await forgetNotices(slug)
    return undefined
  }
  return (
    <div className="notice notice--problem unreached">
      <p>{text.title(total)}</p>
      <ul>
        {first.map(({ number, email, failure }) => (
          <li key={number}>
            <Link to={`/manage/${slug}/submissions/${number}`}>{email}</Link>{' '}
            <span>{messages.invitations.failures[failure]}</span>
          </li>
        ))}
      </ul>
      {total > first.length && <p>{text.others(total - first.length)}</p>}
      {state === 'delivered' && canEdit(role) && (
        <div className="unreached__do">
          <button
            type="button"
            className="link-button"
            aria-disabled={isDoing || undefined}
            onClick={() => void act(again)}
          >
            {messages.invitations.again}
          </button>
          <button
            type="button"
            className="link-button"
            aria-disabled={isDoing || undefined}
            onClick={() => void act(forget)}
          >
            {text.forget}
          </button>
        </div>
      )}
    </div>
  )
}
