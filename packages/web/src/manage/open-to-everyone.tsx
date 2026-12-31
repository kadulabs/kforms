import type { GivenRole, MemberList } from '@kaduforms/api'
import { useId, useState } from 'react'
import { shareWithEveryone } from '../api.ts'
import { messages } from '../messages.ts'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'
import { NoticeLine } from './notice-line.tsx'

const text = messages.members.everyone
const roles = messages.members.roles.given

/** From less to more. */
const levels = ['', 'viewer', 'editor']

interface Props {
  /** Nothing if only who is in the list can enter. */
  role: GivenRole | undefined
  onChange: (list: MemberList) => void
}

/** Whether whoever signs in can enter, without being in the list. To open it is asked, and to close it is not. */
export function OpenToEveryone({ role, onChange }: Props) {
  const { slug, submissions: total } = useManagedForm()
  const [asked, setAsked] = useState<GivenRole>()
  const [hasFailed, setHasFailed] = useState(false)
  const id = useId()
  const open = async (chosen: GivenRole | undefined) => onChange(await shareWithEveryone(slug, chosen))
  const choose = async (chosen: GivenRole | undefined) => {
    setHasFailed(false)
    if (chosen && levels.indexOf(chosen) > levels.indexOf(role ?? '')) return setAsked(chosen)
    await open(chosen).catch(() => setHasFailed(true))
  }
  return (
    <section className="block block--short" aria-labelledby="everyone">
      <h3 className="block__title" id="everyone">
        {text.title}
      </h3>
      <div className="sharing__part">
        <NoticeLine
          notice={hasFailed ? { text: messages.members.failed, isProblem: true } : undefined}
          key={String(hasFailed)}
        />
        <div className="share">
          <label className="share__label" htmlFor={id}>
            {text.label}
          </label>
          <select
            className="input"
            id={id}
            value={role ?? ''}
            aria-describedby={`${id}-now`}
            onChange={({ target }) => void choose((target.value || undefined) as GivenRole | undefined)}
          >
            <option value="">{text.nothing}</option>
            <option value="viewer">{roles.viewer}</option>
            <option value="editor">{roles.editor}</option>
          </select>
        </div>
        <div id={`${id}-now`} role="status">
          {role ? (
            <p className="notice notice--changed">{text.now[role](total)}</p>
          ) : (
            <p className="prop__help">{text.onlyTheList}</p>
          )}
        </div>
      </div>
      {asked && (
        <Confirm
          title={text.ask[asked]}
          detail={
            <>
              {text.before[asked]}
              <strong>{text.submissions(total)}</strong>
              {text.after(total)}
            </>
          }
          action={text.confirm[asked]}
          startsAtCancel
          onConfirm={async () => {
            await open(asked)
            setAsked(undefined)
          }}
          onClose={() => setAsked(undefined)}
        />
      )}
    </section>
  )
}

/** For who does not decide it. */
export const IsForEveryone = ({ role }: { role: GivenRole }) => (
  <section className="block block--short" aria-labelledby="everyone">
    <h3 className="block__title" id="everyone">
      {text.title}
    </h3>
    <div className="sharing__part">
      <p className="sharing__text">{text.seen[role]}</p>
    </div>
  </section>
)
