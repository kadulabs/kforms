import type { InvitationTable } from '@kaduforms/api'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Bold } from './bold.tsx'

const { block: text } = messages.invitations

/** Without a server of email, nobody can be invited: what the form tells its owner is not there either. */
export const useSendsEmail = () => useManagedForm().notified !== undefined

/** To write to who has to answer or, once it has been done, how many have. */
export function InviteBlock({ invitations }: { invitations: InvitationTable }) {
  return (
    <section className="block block--short" aria-labelledby="invite">
      <h3 className="block__title" id="invite">
        {text.title}
      </h3>
      <div className="sharing__part">
        <WhatThereIs {...invitations} />
      </div>
    </section>
  )
}

function WhatThereIs({ invited, answered, isAnonymous }: InvitationTable) {
  const { slug, state, stopped } = useManagedForm()
  const sendsEmail = useSendsEmail()
  if (invited > 0)
    return (
      <>
        <p>
          <Bold>
            {answered === undefined
              ? text.untold(invited)
              : `${text.invited(invited)} ${(isAnonymous ? text.atLeast : text.answered)(answered)}`}
          </Bold>
        </p>
        <Action to={`/manage/${slug}/share/invitations`}>{text.see}</Action>
      </>
    )
  if (!sendsEmail) return <p className="sharing__text">{text.noServer}</p>
  if (stopped) return <p className="sharing__text">{text.stopped}</p>
  if (state === 'closed') return <p className="sharing__text">{text.closed}</p>
  return (
    <>
      <p className="sharing__text">{text.detail}</p>
      <Action to={`/manage/${slug}/share/invite`}>{text.invite}</Action>
    </>
  )
}

const Action = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link className="button" to={to}>
    <Icon name="email" />
    {children}
  </Link>
)
