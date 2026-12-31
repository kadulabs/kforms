import { useId, useRef, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.submissions.none

/** The address of a form, to send it to who has to answer it. */
export function ShareAddress({ slug }: { slug: string }) {
  const id = useId()
  const address = useRef<HTMLInputElement>(null)
  const [isCopied, setIsCopied] = useState(false)
  const copy = async () => {
    // Selected, it can also be copied by hand if the browser does not let us.
    address.current!.select()
    await navigator.clipboard?.writeText(address.current!.value)
    setIsCopied(Boolean(navigator.clipboard))
  }
  return (
    <div className="share">
      <label className="share__label" htmlFor={id}>
        {text.address}
      </label>
      <div className="share__line">
        <input
          ref={address}
          className="input"
          id={id}
          type="text"
          readOnly
          value={`${location.origin}/${slug}`}
        />
        <button type="button" className="button" onClick={() => void copy().catch(() => undefined)}>
          <Icon name={isCopied ? 'check' : 'copy'} />
          <span role="status">{isCopied ? text.copied : text.copy}</span>
        </button>
      </div>
    </div>
  )
}
