import { withoutKeys } from '@kaduforms/core'
import { useMemo, useRef, useState } from 'react'
import { useTellWhatIsWritten } from '../fill/being-written.ts'
import { trialAddress } from '../fill/filling.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { DeviceSwitch } from '../publish/preview-page.tsx'
import { useEditor } from './context.ts'
import { ids } from './ids.ts'

const text = messages.edit.look

/** In the middle, while its look is chosen: the form itself, as in its preview. */
export function LookStage() {
  const { slug } = useManagedForm()
  const { form } = useEditor().state
  const [isPhone, setIsPhone] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  useTellWhatIsWritten(
    frame,
    useMemo(() => withoutKeys(form), [form]),
  )
  return (
    <section className="editor__look" id={ids.form} aria-label={text.stage} tabIndex={-1}>
      <div className="preview__bar">
        <DeviceSwitch isPhone={isPhone} onChange={setIsPhone} />
        <p>{text.stageNote}</p>
      </div>
      <div className={`stage${isPhone ? ' stage--phone' : ''}`}>
        {/* oxlint-disable-next-line react/iframe-missing-sandbox -- It is a page of this same server, and it needs the session. */}
        <iframe
          ref={frame}
          className="stage__frame"
          src={trialAddress(slug)}
          title={text.stageFrame(form.title)}
        />
      </div>
    </section>
  )
}
