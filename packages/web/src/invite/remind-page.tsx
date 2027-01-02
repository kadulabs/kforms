import type { InvitationTable, MailingProposal } from '@kaduforms/api'
import { Navigate, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { remind, sampleOfInvitation, statusOf } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { sayNext } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Bold } from './bold.tsx'
import { useSendsEmail } from './invite-block.tsx'
import { MailingForm } from './mailing-form.tsx'

const { remind: text } = messages.invitations

export interface ToRemind {
  proposal: MailingProposal
  invitations: InvitationTable
}

/** To write again to the ones that have not answered. In an anonymous form it is not said who, nor how many. */
export function RemindPage() {
  const { slug } = useManagedForm()
  const { proposal, invitations } = useLoaderData<ToRemind>()
  const { canRemind, toRemind } = invitations
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const invited = `/manage/${slug}/share/invitations`
  if (!useSendsEmail() || !canRemind) return <Navigate to={invited} replace />
  return (
    <MailingForm
      sample={sampleOfInvitation(slug, { isReminder: true })}
      proposal={proposal}
      title={text.title(toRemind === undefined)}
      back={{ to: invited, text: text.back }}
      action={text.send(toRemind)}
      note={text.note}
      question={{ title: text.ask(toRemind), detail: text.askDetail(toRemind === undefined) }}
      onSend={async (mailing) => {
        try {
          await remind(slug, mailing)
        } catch (error) {
          if (statusOf(error) !== 409) throw error
          // It has been closed, or all of them have answered: what is asked for again says it.
          return revalidate()
        }
        sayNext({ text: text.sent(toRemind) })
        return navigate(invited)
      }}
    >
      <div className="sharing__part">
        <WhoReceivesIt {...invitations} />
      </div>
    </MailingForm>
  )
}

function WhoReceivesIt({ toRemind, states }: InvitationTable) {
  if (toRemind === undefined) return <p>{text.toUnknown}</p>
  const notYet = (states.unanswered ?? 0) - toRemind
  const others = text.others(states.failed ?? 0, states.opted_out ?? 0)
  return (
    <>
      <p>
        <Bold>{text.to(toRemind)}</Bold>
      </p>
      {notYet > 0 && <p className="sharing__text">{text.notYet(notYet)}</p>}
      {others && <p className="sharing__text">{others}</p>}
    </>
  )
}
