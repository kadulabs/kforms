import { type ReactNode, type RefObject, useId, useRef, useState } from 'react'
import { Icon } from './parts.tsx'

interface ButtonProps {
  value: string
  /** Where it is seen. */
  field: RefObject<HTMLInputElement | HTMLTextAreaElement | null>
  /** What the button says. */
  copy: string
  /** And once it is copied, until there is something else to copy. */
  done: string
}

export function CopyButton({ value, field, copy, done }: ButtonProps) {
  const [copied, setCopied] = useState<string>()
  const isCopied = copied === value
  const press = async () => {
    // Selected, it can also be copied by hand if the browser does not let us.
    field.current!.select()
    await navigator.clipboard?.writeText(value)
    if (navigator.clipboard) setCopied(value)
  }
  return (
    <>
      <button
        type="button"
        className="button share__copy"
        onClick={() => void press().catch(() => undefined)}
      >
        <Icon name={isCopied ? 'check' : 'copy'} />
        {isCopied ? done : copy}
      </button>
      <span className="visually-hidden" role="status">
        {isCopied && done}
      </span>
    </>
  )
}

export interface FieldProps extends Pick<ButtonProps, 'copy' | 'done'> {
  label: string
  value: string
  help?: string
  field?: RefObject<HTMLInputElement | null>
  /** After its button. */
  children?: ReactNode
}

/** An address that is only to copy it. */
export function AddressField({ label, value, copy, done, help, field, children }: FieldProps) {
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
        <CopyButton value={value} field={input} copy={copy} done={done} />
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
