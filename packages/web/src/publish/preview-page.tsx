import { useState } from 'react'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { trialAddress } from '../fill/filling.ts'

const text = messages.preview

/** The form as who answers will see it, in a window of its own: it changes with the width, as in a phone. */
export function PreviewPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  return (
    <main className="preview">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      <PreviewFrame address={trialAddress(slug)} title={title} />
    </main>
  )
}

/** `address` is the page to try the form, and `title` the one of the form. */
export function PreviewFrame({ address, title }: { address: string; title: string }) {
  const [isPhone, setIsPhone] = useState(false)
  return (
    <>
      <div className="preview__bar">
        <DeviceSwitch isPhone={isPhone} onChange={setIsPhone} />
        <p>{text.note}</p>
      </div>
      {/* oxlint-disable-next-line react/iframe-missing-sandbox -- It is a page of this same server, and it needs the session. */}
      <iframe
        className={`preview__frame${isPhone ? ' preview__frame--phone' : ''}`}
        src={address}
        title={text.frame(title)}
      />
    </>
  )
}

interface SwitchProps {
  isPhone: boolean
  onChange: (isPhone: boolean) => void
}

/** To see a form as in a computer, or as in a phone. */
export function DeviceSwitch({ isPhone, onChange }: SwitchProps) {
  const devices = [
    { name: text.computer, icon: 'computer', isChosen: !isPhone },
    { name: text.phone, icon: 'phone', isChosen: isPhone },
  ] as const
  return (
    <div className="switch" role="group" aria-label={text.seeAs}>
      {devices.map(({ name, icon, isChosen }) => (
        <button
          key={name}
          type="button"
          className="switch__item"
          aria-pressed={isChosen}
          onClick={() => onChange(icon === 'phone')}
        >
          <Icon name={icon} />
          {name}
        </button>
      ))}
    </div>
  )
}
