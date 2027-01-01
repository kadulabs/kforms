import { type FormSettings, longestTime, type ManagedForm } from '@kaduforms/api'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { NumberProperty, Property } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { fromField, isPast, toField } from '../when.ts'
import { Group, useSettings, useWhenWritten } from './group.tsx'
import { MessageProperty } from './message-property.tsx'
import { termOf } from './term.ts'

const text = messages.settings.when

export function When() {
  const form = useManagedForm()
  const { status, set } = useSettings()
  const { state, stopped } = form
  return (
    <Group id="when" title={text.title} status={status}>
      <div className="receiving">
        <div role="status">
          <FormState state={state} />
          <p>{whatHappens(form)}</p>
        </div>
        {(state === 'open' || state === 'scheduled' || state === 'closed') && !stopped && (
          <button
            type="button"
            className="button"
            onClick={() => void set({ state: state === 'open' ? 'closed' : 'open' })}
          >
            {text.change[state]}
          </button>
        )}
      </div>
      {!stopped?.isForGood && <Dates onChange={set} />}
      <TimeLimit onChange={set} />
      <MessageProperty
        id="closed-message"
        label={text.message}
        help={text.messageHelp}
        value={form.closedMessage}
        inLanguages={form.closedMessageIn}
        onChange={(closedMessage) => set({ closedMessage })}
        onTranslate={(closedMessageIn) => set({ closedMessageIn })}
      />
    </Group>
  )
}

function TimeLimit({ onChange }: { onChange: (settings: FormSettings) => unknown }) {
  const { timeLimit } = useManagedForm()
  const { write, keep } = useWhenWritten(onChange)
  return (
    <div onBlur={keep}>
      <NumberProperty
        id="time-limit"
        label={text.timeLimit}
        help={text.timeLimitHelp}
        value={timeLimit}
        min={1}
        max={longestTime}
        onChange={(minutes) => write({ timeLimit: minutes ?? null })}
      />
    </div>
  )
}

function whatHappens(form: ManagedForm): string {
  const { state, closesAt, stopped } = form
  if (stopped) return stopped.isForGood ? text.stopped : text.suspended
  if (state === 'closed') return text.closed
  if (state !== 'draft') return termOf(form) ?? text.open
  return `${text.draft} ${closesAt && isPast(closesAt) ? text.isLate : (termOf(form) ?? '')}`.trim()
}

const names = ['opensAt', 'closesAt'] as const

/** When it opens and closes by itself. */
function Dates({ onChange }: { onChange: (term: FormSettings) => Promise<boolean> }) {
  const form = useManagedForm()
  const kept = { opensAt: toField(form.opensAt), closesAt: toField(form.closesAt) }
  const fields = useRef<HTMLDivElement>(null)
  /** The ones that are written could not be kept, and are still there. */
  const [isWrong, setIsWrong] = useState(false)
  const { write, keep, forget } = useWhenWritten(async (term: FormSettings) =>
    setIsWrong(await onChange(term)),
  )
  const read = () => {
    const written = names.map((name) => ({ name, field: fieldOf(fields, name) }))
    if (!written.every(({ field }) => isWhole(field))) return forget()
    // If both are different, both of them: one can be right only with the other.
    const changed = written.filter(({ name, field }) => field.value !== kept[name])
    if (changed.length > 0)
      return write(Object.fromEntries(changed.map(({ name, field }) => [name, fromField(field.value)])))
    forget()
    setIsWrong(false)
  }
  return (
    <div className="props__pair props__pair--times" ref={fields}>
      {names.map((name) => (
        <DateField
          key={name}
          name={name}
          value={kept[name]}
          isWrong={isWrong}
          onChange={read}
          onLeave={keep}
        />
      ))}
      <div role="alert" id="dates-problem">
        {isWrong && (
          <p className="question__error">
            <Icon name="alert" />
            {text.wrong}
          </p>
        )}
      </div>
      <p className="prop__help" id="dates-help">
        {text.datesHelp}
      </p>
    </div>
  )
}

interface DateFieldProps {
  name: (typeof names)[number]
  /** The one that is kept. */
  value: string
  isWrong: boolean
  onChange: () => void
  onLeave: () => void
}

function DateField({ name, value, isWrong, onChange, onLeave }: DateFieldProps) {
  const field = useRef<HTMLInputElement>(null)
  // To open it or to close it by hand can take away its date. While it is being written, it is not touched.
  useEffect(() => {
    if (field.current && field.current !== document.activeElement) field.current.value = value
  }, [value])
  return (
    <Property id={name} label={text[name]}>
      <input
        ref={field}
        id={name}
        aria-invalid={isWrong || undefined}
        aria-describedby={`${isWrong ? 'dates-problem ' : ''}dates-help`}
        className="input"
        type="datetime-local"
        name={name}
        max="9999-12-31T23:59"
        defaultValue={value}
        onChange={onChange}
        onBlur={onLeave}
      />
    </Property>
  )
}

const fieldOf = (fields: RefObject<HTMLDivElement | null>, name: string) =>
  fields.current!.querySelector<HTMLInputElement>(`[name=${name}]`)!

/** Half written, or in the first century, while its year is written, it is not a date yet. */
const isWhole = ({ value, validity }: HTMLInputElement) =>
  !validity.badInput && (value === '' || value >= '2000')
