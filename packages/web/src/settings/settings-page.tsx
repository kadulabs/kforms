import type { FormSettings } from '@kforms/api'
import { type ReactNode, useState } from 'react'
import { useRevalidator } from 'react-router'
import { changeSettings } from '../api.ts'
import { CheckProperty, OptionText } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { Allowlist } from './allowlist.tsx'

const text = messages.settings

/** What is decided of a form apart from what it says. It is so as soon as it is chosen. */
export function SettingsPage() {
  const institution = useInstitution()
  const { title } = useManagedForm()
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <div className="settings__intro">
        <h2 className="toolbar__title">{text.title}</h2>
        <p className="page__text">{text.detail}</p>
      </div>
      <div className="settings">
        <div className="settings__side">
          <Who />
          <InHomePage />
        </div>
        <div className="settings__side">
          <When />
        </div>
      </div>
    </main>
  )
}

type Status = 'saving' | 'saved' | 'failed'

/** The changes of a group of settings, one after another, and whether the last one is kept. */
function useSettings() {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [status, setStatus] = useState<Status>()
  const set = async (settings: FormSettings) => {
    setStatus('saving')
    try {
      await changeSettings(slug, settings)
      await revalidate()
      setStatus('saved')
    } catch {
      setStatus('failed')
    }
  }
  return { status, set: (settings: FormSettings) => void set(settings) }
}

interface GroupProps {
  id: string
  title: string
  status: Status | undefined
  children: ReactNode
  /** What goes under it, from side to side. */
  after?: ReactNode
}

function Group({ id, title, status, children, after }: GroupProps) {
  return (
    <section className="block" aria-labelledby={id}>
      <div className="block__bar">
        <h3 className="block__title" id={id}>
          {title}
        </h3>
        <p className={`save-state save-state--${status ?? 'saved'}`} role="status">
          {(status === 'saving' || status === 'saved') && (
            <>
              <Icon name="saved" />
              {messages.edit[status]}
            </>
          )}
        </p>
      </div>
      <div className="props">
        {children}
        <div role="alert">
          {status === 'failed' && <p className="notice notice--problem">{text.failed}</p>}
        </div>
      </div>
      {after}
    </section>
  )
}

function Who() {
  const { needsAccount, isLimited, isAnonymous, isOnce, submissions } = useManagedForm()
  const { status, set } = useSettings()
  const { who } = text
  const kinds = [
    { ...who.anyone, settings: { needsAccount: false } },
    { ...who.account, settings: { needsAccount: true, isLimited: false } },
    { ...who.list, settings: { needsAccount: true, isLimited: true } },
  ]
  const chosen = !needsAccount ? 0 : isLimited ? 2 : 1
  return (
    <Group id="who" title={who.title} status={status} after={chosen === 2 && <Allowlist />}>
      <div className="options" role="radiogroup" aria-labelledby="who">
        {kinds.map(({ name, detail, settings }, index) => (
          <label key={name} className="option">
            <input
              className="option__mark"
              type="radio"
              name="who"
              checked={index === chosen}
              onChange={() => set(settings)}
            />
            <OptionText name={name} description={detail} />
          </label>
        ))}
      </div>
      {needsAccount && (
        <div className="props__own">
          <div className="options">
            <CheckProperty
              label={who.once}
              {...(isAnonymous && { help: who.onceAnonymous })}
              isChecked={isOnce}
              onChange={(isChecked) => set({ isOnce: isChecked })}
            />
            <CheckProperty
              label={who.anonymous}
              help={isAnonymous && submissions > 0 ? who.anonymousLater : who.anonymousDetail}
              isChecked={isAnonymous}
              onChange={(isChecked) => set({ isAnonymous: isChecked })}
            />
          </div>
        </div>
      )}
    </Group>
  )
}

function When() {
  const { state } = useManagedForm()
  const { status, set } = useSettings()
  const { when } = text
  const isOpen = state === 'open'
  return (
    <Group id="when" title={when.title} status={status}>
      <div className="receiving">
        <div role="status">
          <FormState state={state} />
          <p>{when[state]}</p>
        </div>
        {state !== 'draft' && (
          <button type="button" className="button" onClick={() => set({ state: isOpen ? 'closed' : 'open' })}>
            {isOpen ? when.close : when.openAgain}
          </button>
        )}
      </div>
    </Group>
  )
}

function InHomePage() {
  const { isListed, needsAccount, isLimited } = useManagedForm()
  const { status, set } = useSettings()
  return (
    <Group id="home" title={text.home.title} status={status}>
      <CheckProperty
        label={text.home.show}
        help={needsAccount && isLimited ? text.home.limited : text.home.detail}
        isChecked={isListed}
        onChange={(isChecked) => set({ isListed: isChecked })}
      />
    </Group>
  )
}
