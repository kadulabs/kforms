import { longestCollectionName } from '@kaduforms/api'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Confirm } from '../manage/confirm.tsx'
import { messages } from '../messages.ts'
import { Problem } from './pick-list.tsx'

const text = messages.collections

interface Props {
  title: string
  detail?: ReactNode
  action: string
  proposed?: string
  /** It returns false if there is already one with that name. */
  onSave: (name: string) => Promise<boolean>
  onClose: () => void
}

/** The name of a collection: of a new one, or to change it. */
export function NameDialog({ title, detail, action, proposed = '', onSave, onClose }: Props) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string>()
  // Whoever writes at once changes all of it.
  useEffect(() => field.current!.select(), [])
  const save = async () => {
    setProblem(undefined)
    const name = field.current!.value.trim()
    if (name && (await onSave(name))) return
    setProblem(name ? text.taken : text.missing)
    field.current!.focus()
  }
  return (
    <Confirm title={title} detail={detail} action={action} isForm onConfirm={save} onClose={onClose}>
      <div className={`prop ${problem ? 'question--error' : ''}`}>
        <label className="question__label" htmlFor={id}>
          {text.name}
        </label>
        <input
          ref={field}
          className="input"
          id={id}
          type="text"
          maxLength={longestCollectionName}
          autoComplete="off"
          defaultValue={proposed.slice(0, longestCollectionName)}
          aria-required="true"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem && `${id}-problem`}
        />
        {problem && <Problem id={`${id}-problem`} text={problem} />}
      </div>
    </Confirm>
  )
}
