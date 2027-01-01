import type { GivenRole, Member, MemberLink, MemberList } from '@kaduforms/api'
import { useEffect, useRef, useState } from 'react'
import { cancelMemberLink, createMemberLink } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { AddressField } from '../share/copy.tsx'
import { addressOf } from '../share/share-address.tsx'
import { RoleField } from './add-member.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { type Notice, NoticeLine } from './notice-line.tsx'

const text = messages.members.link

interface Props {
  link: MemberLink | undefined
  members: Member[]
  onChange: (list: MemberList) => void
}

/** Whoever opens it stays in the list. There is only one, and what it lets do is decided before creating it. */
export function LinkToEnter({ link, members, onChange }: Props) {
  const { slug } = useManagedForm()
  const [role, setRole] = useState<GivenRole>('viewer')
  const [notice, setNotice] = useState<Notice>()
  const [state, setState] = useState<'creating' | 'created' | 'asking'>()
  const field = useRef<HTMLInputElement>(null)
  // The button that was pressed is no longer there.
  useEffect(() => {
    if (link && state === 'created') field.current?.focus()
  }, [link, state])
  const create = async () => {
    if (state === 'creating') return
    setState('creating')
    setNotice(undefined)
    try {
      onChange(await createMemberLink(slug, role))
      setState('created')
    } catch {
      setState(undefined)
      setNotice({ text: messages.members.failed, isProblem: true })
    }
  }
  const cancel = async () => {
    onChange(await cancelMemberLink(slug))
    setState(undefined)
    setNotice({ text: text.cancelled })
  }
  return (
    <section className="block block--short" aria-labelledby="member-link">
      <h3 className="block__title" id="member-link">
        {text.title}
      </h3>
      <div className="sharing__part">
        <NoticeLine notice={notice} />
        {link ? (
          <>
            <AddressField
              label={text.label[link.role]}
              value={addressOf(`join/${link.code}`)}
              help={text.help}
              field={field}
            />
            <button
              type="button"
              className="button button--remove"
              aria-haspopup="dialog"
              onClick={() => setState('asking')}
            >
              <Icon name="remove" />
              {text.cancel}
            </button>
          </>
        ) : (
          <>
            <p className="sharing__text">{text.detail}</p>
            <div className="share">
              <span className="share__label" aria-hidden="true">
                {text.role}
              </span>
              <div className="share__line">
                <RoleField label={text.role} role={role} roles={['viewer', 'editor']} onChange={setRole} />
                <button
                  type="button"
                  className="button"
                  aria-disabled={state === 'creating' || undefined}
                  onClick={() => void create()}
                >
                  <Icon name="link" />
                  {text.create}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {state === 'asking' && (
        <Confirm
          title={text.ask}
          detail={
            <>
              <strong>{text.forEver}</strong>
              {text.stay(members.filter(({ isByLink }) => isByLink).length)}
            </>
          }
          action={text.cancel}
          isFinal
          onConfirm={cancel}
          onClose={() => setState((now) => (now === 'asking' ? undefined : now))}
        />
      )}
    </section>
  )
}
