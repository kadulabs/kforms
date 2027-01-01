import { formatNumber } from '@kaduforms/core'
import { type ReactNode, type Ref, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Clash, PropertyTop, useWriter } from './company.tsx'

// The fields of the properties. Each one only passes on what can be in a form: what cannot stays in its field, with what is
// wrong, and the form has what it had.

const text = messages.edit.properties

interface Common {
  /** Different in each field that is seen at the same time. */
  id: string
  label: string
  help?: string | undefined
}

/** What is around a field. */
export function Property({
  id,
  label,
  hiddenLabel,
  help,
  isRequired = false,
  problem,
  className = '',
  children,
}: Common & {
  /** What is only said to who does not see what is around. */
  hiddenLabel?: string
  isRequired?: boolean
  problem?: string | undefined
  className?: string
  children: ReactNode
}) {
  const writer = useWriter(id)
  return (
    <div className={`prop ${className}${writer.className}`}>
      <PropertyTop note={writer.note}>
        <label className="question__label" htmlFor={id}>
          {hiddenLabel && <span className="visually-hidden">{hiddenLabel}: </span>}
          {label}
          {isRequired && (
            <>
              <span className="question__required" aria-hidden="true">
                {' *'}
              </span>
              <span className="visually-hidden"> ({messages.fill.required})</span>
            </>
          )}
        </label>
      </PropertyTop>
      <div>
        {children}
        {problem && (
          <p className="question__error" id={`${id}-problem`}>
            <Icon name="alert" />
            <span>
              <span className="visually-hidden">{messages.fill.error}</span> {problem}
            </span>
          </p>
        )}
      </div>
      <Clash field={id} />
      {help && (
        <p className="prop__help" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  )
}

/** What a field says of itself to who does not see it. */
export const described = ({
  id,
  help,
  problem,
}: Pick<Common, 'id' | 'help'> & { problem?: string | undefined }) => ({
  id,
  'aria-invalid': problem ? true : undefined,
  'aria-describedby':
    [problem && `${id}-problem`, help && `${id}-help`].filter(Boolean).join(' ') || undefined,
})

interface TextProps extends Common {
  value: string | undefined
  onChange: (value: string) => void
  /** How many lines are seen. */
  rows?: number
  /** What is said in several lines, or only in one, that can still take several when it does not fit. */
  isLong?: boolean
  maxLength?: number
  isRequired?: boolean
  problem?: string | undefined
}

export function TextProperty({
  value = '',
  onChange,
  rows = 1,
  isLong = false,
  maxLength = isLong ? 10_000 : 500,
  ...common
}: TextProps) {
  return (
    <Property {...common}>
      <textarea
        {...described(common)}
        className="input"
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={({ target }) =>
          onChange(isLong ? target.value : target.value.replace(/\s*[\r\n]+\s*/g, ' '))
        }
      />
    </Property>
  )
}

interface NumberOptions {
  value: number | undefined
  onChange: (value: number | undefined) => void
  min?: number
  max?: number
  /** Without it, only whole numbers. */
  hasDecimals?: boolean
  /** The most that it can have. */
  mostDecimals?: number
}

/** What is written in the field of a number, and what is wrong with it. */
export function useNumber({
  value,
  onChange,
  min = -Infinity,
  max = Infinity,
  hasDecimals = false,
  mostDecimals = 6,
}: NumberOptions) {
  const [written, setWritten] = useState(() => toText(value))
  const [last, setLast] = useState(value)
  // It has changed from outside, such as when it is undone.
  if (value !== last) {
    setLast(value)
    setWritten(toText(value))
  }
  const problemOf = (next: string) => {
    const number = toNumber(next)
    if (next.trim() === '') return undefined
    if (number === undefined) return text.notANumber
    if (!hasDecimals && !Number.isInteger(number)) return text.notAWholeNumber
    if (decimalsOf(number) > mostDecimals) return text.tooManyDecimals(mostDecimals)
    if (number >= min && number <= max) return undefined
    return max === Infinity
      ? text.atLeast(formatNumber(min))
      : text.between(formatNumber(min), formatNumber(max))
  }
  const problem = problemOf(written)
  const write = (next: string) => {
    setWritten(next)
    if (problemOf(next)) return
    setLast(toNumber(next))
    onChange(toNumber(next))
  }
  const input = {
    className: 'input',
    type: 'text',
    inputMode: hasDecimals ? 'decimal' : 'numeric',
    autoComplete: 'off',
    value: written,
    onChange: ({ target }: { target: { value: string } }) => write(target.value),
  } as const
  return { input, problem }
}

export function NumberProperty(props: Common & NumberOptions) {
  const { id, label, help } = props
  const { input, problem } = useNumber(props)
  return (
    <Property id={id} label={label} help={help} problem={problem}>
      <input {...described({ id, help, problem })} {...input} />
    </Property>
  )
}

/** Without what a computer adds, that would be many more. */
export const decimalsOf = (value: number) => `${value}`.split('.')[1]?.length ?? 0

const toText = (value: number | undefined) => (value === undefined ? '' : `${value}`.replace('.', ','))
const toNumber = (written: string) =>
  // With only the comma, somebody is still writing it.
  /^-?\d{1,15}([.,]\d{0,6})?$/.test(written.trim()) ? Number(written.trim().replace(',', '.')) : undefined

interface PickedProps extends Common {
  value: string | undefined
  problem?: string | undefined
  onChange: (value: string | undefined) => void
}

export const DateProperty = (props: PickedProps) => <PickedProperty {...props} type="date" />
export const TimeProperty = (props: PickedProps) => <PickedProperty {...props} type="time" />

const PickedProperty = ({
  type,
  value = '',
  onChange,
  ...common
}: PickedProps & { type: 'date' | 'time' }) => (
  <Property {...common}>
    <input
      {...described(common)}
      className="input"
      type={type}
      {...(type === 'date' && { min: '1000-01-01', max: '9999-12-31' })}
      value={value}
      // Half written, the browser says that it is blank, and nothing changes until it is whole.
      onChange={({ target }) => {
        if (!target.validity.badInput) onChange(target.value || undefined)
      }}
    />
  </Property>
)

interface CheckProps {
  id?: string
  label: string
  help?: string | undefined
  /** With what has been chosen in others, it cannot be. What it was is kept, and it is again when it can. */
  whyNot?: string | undefined
  /** Why not is already seen beside: it is only said to who does not see it, and nothing moves. */
  isWhyKnown?: boolean
  isChecked: boolean
  onChange: (isChecked: boolean) => void
}

export const CheckProperty = ({
  id,
  label,
  help,
  whyNot,
  isWhyKnown = false,
  isChecked,
  onChange,
}: CheckProps) => (
  <label className="option">
    <input
      id={id}
      className="option__mark"
      type="checkbox"
      aria-disabled={whyNot ? true : undefined}
      checked={isChecked && !whyNot}
      onChange={({ target }) => {
        if (!whyNot) onChange(target.checked)
      }}
    />
    <OptionText name={label} description={(!isWhyKnown && whyNot) || help} />
    {isWhyKnown && whyNot && <span className="visually-hidden">{whyNot}</span>}
  </label>
)

/** The text of something that is chosen, as in a question. */
export const OptionText = ({ name, description }: { name: string; description?: string | undefined }) => (
  <span className="option__text">
    <span className="option__name" data-name={name}>
      {name}
    </span>
    {description && <span className="option__description">{description}</span>}
  </span>
)

interface EitherProps {
  id: string
  label: string
  /** The name when it is false, and when it is true. */
  names: [string, string]
  value: boolean
  onChange: (value: boolean) => void
}

/** One of two. */
export const EitherProperty = ({ names: [no, yes], value, onChange, ...common }: EitherProps) => (
  <PickProperty
    {...common}
    className="options--pair"
    names={{ no, yes }}
    value={value ? 'yes' : 'no'}
    onChange={(name) => onChange(name === 'yes')}
  />
)

interface PickProps<Name extends string> {
  id: string
  label: string
  /** The text of each one, in order. */
  names: Record<Name, string>
  /** What each one means, if its name does not say it all. */
  descriptions?: Partial<Record<Name, string | undefined>>
  className?: string
  /** Nothing, while none of them has been chosen. */
  value: Name | undefined
  onChange: (value: Name) => void
  /** What is at the end of each one, that is only to look at it. */
  drawing?: (name: Name) => ReactNode
}

/** One of a few, and all of them are seen. */
export const PickProperty = <Name extends string>({
  id,
  label,
  names,
  descriptions = {},
  className = '',
  value,
  onChange,
  drawing,
}: PickProps<Name>) => (
  <fieldset className="prop">
    <legend className="question__label">{label}</legend>
    <div className={`options ${className}`}>
      {(Object.entries(names) as [Name, string][]).map(([name, title], index) => (
        <label key={name} className="option">
          <input
            // To go to all of them is to go to the first one.
            id={index === 0 ? id : undefined}
            className="option__mark"
            type="radio"
            name={id}
            checked={value === name}
            onChange={() => onChange(name)}
          />
          <OptionText name={title} description={descriptions[name]} />
          {drawing && (
            <span className="option__drawing" aria-hidden="true">
              {drawing(name)}
            </span>
          )}
        </label>
      ))}
    </div>
  </fieldset>
)

interface PlaceProps extends Common {
  className?: string
  problem?: string | undefined
  value: string
  onChange: (value: string) => void
  /** `<option>` and `<optgroup>`. */
  children: ReactNode
}

export const SelectProperty = ({ value, onChange, children, ...common }: PlaceProps) => (
  <Property {...common}>
    <select
      {...described(common)}
      className="input"
      value={value}
      onChange={({ target }) => onChange(target.value)}
    >
      {children}
    </select>
  </Property>
)

/** For the ones that go together, with one help for the two of them. */
export const Pair = ({ help, children }: { help?: ReactNode; children: ReactNode }) => (
  <div className="props__pair">
    {children}
    {help && <p className="prop__help">{help}</p>}
  </div>
)

/** What is still to be done, or cannot be as it is. Nobody has to do it now. */
export const Missing = ({ children }: { children: ReactNode }) => (
  <p className="answer-key answer-key--missing">
    <Icon name="alert" />
    <span>{children}</span>
  </p>
)

interface WrittenProps extends Common {
  value: string
  problem: string | undefined
  onChange: (value: string) => void
  /** With the Enter key, or when somebody goes to another place. */
  onFinish: () => void
  fieldRef?: Ref<HTMLInputElement>
}

/** One that does not change anything until it is finished. */
export const FinishedProperty = ({
  value,
  problem,
  onChange,
  onFinish,
  fieldRef,
  ...common
}: WrittenProps) => (
  <Property {...common} problem={problem}>
    <input
      {...described({ ...common, problem })}
      ref={fieldRef}
      className="input"
      type="text"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      value={value}
      onChange={({ target }) => onChange(target.value)}
      onBlur={onFinish}
      onKeyDown={({ key }) => {
        if (key === 'Enter') onFinish()
      }}
    />
  </Property>
)
