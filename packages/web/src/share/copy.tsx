import { useId, useRef } from 'react'
import { messages } from '../messages.ts'
import { AddressField as Field, CopyButton, type FieldProps } from '../pages/copy.tsx'

const { copy, copied } = messages.share

/** The one of the pages of who manages a form. */
export const AddressField = ({
  done = copied,
  ...field
}: Omit<FieldProps, 'copy' | 'done'> & { done?: string }) => <Field {...field} copy={copy} done={done} />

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
      <CopyButton value={value} field={field} copy={copy} done={copied} />
    </>
  )
}
