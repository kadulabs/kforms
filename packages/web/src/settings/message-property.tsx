import { described, Property } from '../edit/fields.tsx'
import { useWhenWritten } from './group.tsx'

interface Props {
  id: string
  label: string
  help: string
  value: string | undefined
  onChange: (value: string) => Promise<unknown>
}

/** What the owner of a form says to who answers it, in one or several lines. */
export function MessageProperty({ id, label, help, value, onChange }: Props) {
  const { write, keep } = useWhenWritten(onChange)
  return (
    <Property id={id} label={label} help={help}>
      <textarea
        {...described({ id, help })}
        className="input"
        rows={1}
        maxLength={1000}
        defaultValue={value}
        onChange={({ target }) => write(target.value)}
        onBlur={keep}
      />
    </Property>
  )
}
