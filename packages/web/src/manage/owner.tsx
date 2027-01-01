import type { AskedHandover, GivenRole, Member, MemberRole } from '@kaduforms/api'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { leaveForm } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { dayBefore } from '../when.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { isGroup, nameOf, waysOf } from './member-names.ts'
import { sayNext } from './notice-line.tsx'
import { useIsHeld } from './stopped.tsx'

const text = messages.members

interface OwnerProps {
  members: Member[]
  /** If it has been asked to another one. */
  handover: AskedHandover | undefined
  onCancel: () => Promise<void>
  /** What whoever signs in can do. */
  everyone: GivenRole | undefined
}

/** Whose it is, and what only it can do. For the others, how to leave it. */
export function Owner({ members, handover, onCancel, everyone }: OwnerProps) {
  const { slug, role, title, owner, isOfGroup, ownerEmail, stopped } = useManagedForm()
  const isHeld = useIsHeld()
  const { notHandedOver, notHandedOverForGood } = messages.managedForm.stopped
  const { yours, ofGroup, is, theirs, theirsAll, write } = text.owner
  return (
    <section className="block block--short" aria-labelledby="owner">
      <h3 className="block__title" id="owner">
        {text.owner.title}
      </h3>
      <div className="sharing__part">
        {role === 'owner' ? (
          <>
            {handover ? (
              <Asked handover={handover} from={isOfGroup ? owner : undefined} />
            ) : (
              <p className="sharing__text">{isOfGroup ? ofGroup(owner) : yours}</p>
            )}
            {handover && !handover.ended ? (
              <button type="button" className="button" onClick={() => void onCancel()}>
                {text.handover.cancel}
              </button>
            ) : isHeld ? (
              <p className="prop__help">{stopped?.isForGood ? notHandedOverForGood : notHandedOver}</p>
            ) : (
              <Link className="button" to={`/manage/${slug}/members/handover`}>
                <Icon name="person" />
                {text.handover.start}
              </Link>
            )}
          </>
        ) : (
          <>
            <p className="sharing__text">
              {is}
              <strong>{owner}</strong>
              {isOfGroup ? theirsAll : theirs}{' '}
              {ownerEmail && (
                <>
                  {write[0]}
                  <a href={mailTo(ownerEmail, title)}>{write[1]}</a>
                  {write[2]}
                </>
              )}
            </p>
            <Leave members={members} everyone={everyone} />
          </>
        )}
      </div>
    </section>
  )
}

interface AskedProps {
  handover: AskedHandover
  /** The group that has the form, if it is of one. */
  from: string | undefined
}

/** Who has been asked to take it, until when, or how it has ended. */
function Asked({ handover, from }: AskedProps) {
  const { to, by, until, ended, isGroup: isToGroup } = handover
  const { asked, stillThere, declined, expired } = text.handover
  if (ended)
    return (
      <p className="sharing__text">
        <strong>{to}</strong> {ended === 'declined' ? declined : expired} {stillThere(from)}
      </p>
    )
  return (
    <p className="notice notice--changed">
      <span>
        {by ? asked.by(by) : asked.you}
        {isToGroup && asked.group}
        <strong>{to}</strong>
        {asked.what(isToGroup)} {asked.until(dayBefore(new Date(until)), isToGroup)} {asked.meanwhile(from)}
      </span>
    </p>
  )
}

/** To write to whose a form is, about it. */
export const mailTo = (email: string, title: string) =>
  `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(title.trim() || messages.myForms.untitled)}`

/** Who is only in a group cannot: it is not in the list. If it is for everybody, what is left is its place among its own forms. */
function Leave({ members, everyone }: Pick<OwnerProps, 'members' | 'everyone'>) {
  const { slug, title: written, role } = useManagedForm()
  const navigate = useNavigate()
  const [isAsking, setIsAsking] = useState(false)
  const { leave } = text
  const title = written.trim() || messages.myForms.untitled
  const own = members.find((member) => member.isYou && !isGroup(member))
  const groups = members.filter((member) => member.isYou && isGroup(member)).map(nameOf)
  if (!own && groups.length > 0) return <p className="prop__help">{leave.byGroup(groups)}</p>
  const detail = everyone ? leave.isForEveryone : leave.detail
  // Who edits it because it is in the list can be left only seeing it.
  const isLess = role === 'editor' && everyone === 'viewer'
  const after = isLess ? leave.onlySeen : leave.sameAsNow
  const confirm = async () => {
    const ways = waysOf(await leaveForm(slug))
    sayNext({ text: own && ways.length > 0 ? leave.stillIn(title, ways) : leave.done(title) })
    await navigate('/manage', { replace: true })
  }
  return (
    <>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => setIsAsking(true)}>
        {leave.action}
      </button>
      <p className="prop__help">{detail}</p>
      {isAsking && (
        <Confirm
          title={leave.ask(title)}
          detail={everyone ? after : `${leave.what[role as MemberRole]} ${detail}`}
          action={leave.confirm}
          startsAtCancel
          onConfirm={confirm}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
