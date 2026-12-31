import { type ReactNode, type RefObject, useId, useRef, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.share

interface ButtonProps {
  value: string
  /** Where it is seen. */
  field: RefObject<HTMLInputElement | HTMLTextAreaElement | null>
  /** What it says once it is copied, until there is something else to copy. */
  done?: string | undefined
}

export function CopyButton({ value, field, done = text.copied }: ButtonProps) {
  const [copied, setCopied] = useState<string>()
  const isCopied = copied === value
  const copy = async () => {
    // Selected, it can also be copied by hand if the browser does not let us.
    field.current!.select()
    await navigator.clipboard?.writeText(value)
    if (navigator.clipboard) setCopied(value)
  }
  return (
    <>
      <button type="button" className="button share__copy" onClick={() => void copy().catch(() => undefined)}>
        <Icon name={isCopied ? 'check' : 'copy'} />
        {isCopied ? done : text.copy}
      </button>
      <span className="visually-hidden" role="status">
        {isCopied && done}
      </span>
    </>
  )
}

interface FieldProps {
  label: string
  value: string
  done?: string
  help?: string
  field?: RefObject<HTMLInputElement | null>
  /** After its button. */
  children?: ReactNode
}

/** The code of a frame, that goes in the page of another web. */
export function CodeField({ label, value }: { label: string; value: string }) {
  const id = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  return (
    <>
      <div className="code">
        <label className="share__label" htmlFor={id}>
          {label}
        </label>
        <textarea ref={field} className="input" id={id} rows={4} readOnly spellCheck={false} value={value} />
      </div>
      <CopyButton value={value} field={field} />
    </>
  )
}

/** An address that is only to copy it. */
export function AddressField({ label, value, done, help, field, children }: FieldProps) {
  const id = useId()
  const own = useRef<HTMLInputElement>(null)
  const input = field ?? own
  return (
    <div className="share">
      <label className="share__label" htmlFor={id}>
        {label}
      </label>
      <div className="share__line">
        <input
          ref={input}
          className="input"
          id={id}
          type="text"
          readOnly
          value={value}
          aria-describedby={help && `${id}-help`}
        />
        <CopyButton value={value} field={input} done={done} />
        {children}
      </div>
      {help && (
        <p className="prop__help" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  )
}
