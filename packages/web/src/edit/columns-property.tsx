import {
  type ColumnType,
  columnTypeNames,
  longestUnit,
  mostTableColumns,
  newColumn,
  newOption,
  type TableColumn,
} from '@kaduforms/core'
import { type ReactNode, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { CheckProperty, DateProperty, NumberProperty, Pair, TextProperty, TimeProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { ListProperty } from './options.tsx'

const text = messages.edit.properties.question
const own = text.column

interface Props {
  columns: TableColumn[]
  /** `field` is where it was written, to undo at once what is written without a pause. */
  onChange: (columns: TableColumn[], field?: string) => void
}

/** The columns of a table: the name of each one, and what is written in it. */
export const ColumnsProperty = ({ columns, onChange }: Props) => (
  <ListProperty
    names={text.columns}
    items={columns}
    newItem={(label) => newColumn('text', label)}
    fieldOf={ids.column}
    className="column"
    help={text.columns.help(mostTableColumns)}
    most={mostTableColumns}
    renderBeside={(column, name) => (
      <ColumnProperties
        column={column}
        name={name}
        onChange={(next, field) =>
          onChange(
            columns.map((each) => (each.id === column.id ? next : each)),
            field && `${column.id} ${field}`,
          )
        }
      />
    )}
    onChange={onChange}
  />
)

interface ColumnProps {
  column: TableColumn
  name: string
  onChange: (column: TableColumn, field?: string) => void
}

function ColumnProperties({ column, name, onChange }: ColumnProps) {
  const { id, label, type, required = false } = column
  const write = (changes: object, field?: string) =>
    onChange(
      Object.fromEntries(
        Object.entries({ ...column, ...changes }).filter(([, value]) => value !== undefined),
      ) as TableColumn,
      field,
    )
  const details = detailsOf(column, write)
  return (
    <div className="column__own">
      <div className="column__kind">
        <select
          className="input"
          aria-label={own.typeOf(name)}
          value={type}
          onChange={({ target }) =>
            onChange({
              ...newColumn(target.value as ColumnType, label),
              id,
              ...(required && { required }),
            })
          }
        >
          {columnTypeNames.map((each) => (
            <option key={each} value={each}>
              {messages.edit.types[each].name}
            </option>
          ))}
        </select>
        <label className="option">
          <input
            className="option__mark"
            type="checkbox"
            checked={required}
            onChange={({ target }) => write({ required: target.checked || undefined })}
          />
          <span>
            {text.required}
            <span className="visually-hidden"> «{name}»</span>
          </span>
        </label>
      </div>
      {details && (
        // Of another type, it is another one.
        <Details key={type} title={details.title(name)} said={details.said} startsOpen={details.isToBeDone}>
          {details.fields}
        </Details>
      )}
    </div>
  )
}

interface DetailsProps {
  title: ReactNode
  /** What has been chosen, without opening it. */
  said: string
  startsOpen: boolean
  children: ReactNode
}

function Details({ title, said, startsOpen, children }: DetailsProps) {
  const [isOpen, setIsOpen] = useState(startsOpen)
  return (
    <details className="fold" open={isOpen} onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}>
      <summary>
        <span className="question__label">{title}</span>
        <span className="fold__state">{said}</span>
        <Icon name="menu" />
      </summary>
      <div className="fold__body">{children}</div>
    </details>
  )
}

const titled = (title: string) => (name: string) => (
  <>
    {title}
    <span className="visually-hidden"> «{name}»</span>
  </>
)

/** What a column of some types has besides its name. */
function detailsOf(column: TableColumn, write: (changes: object, field?: string) => void) {
  const place = ids.column(column.id)
  switch (column.type) {
    case 'number':
      return {
        title: titled(own.number),
        said: [column.unit, column.decimals && own.decimals(column.decimals)].filter(Boolean).join(' · '),
        isToBeDone: false,
        fields: (
          <>
            <Pair>
              <TextProperty
                id={ids.unitOf(place)}
                label={text.unit}
                maxLength={longestUnit}
                value={column.unit}
                onChange={(unit) => write({ unit: unit || undefined }, 'unit')}
              />
              <NumberProperty
                id={`${place}-decimals`}
                label={text.decimals}
                value={column.decimals}
                min={0}
                max={6}
                onChange={(decimals) => write({ decimals }, 'decimals')}
              />
            </Pair>
            <Pair help={text.numberHelp}>
              <NumberProperty
                id={`${place}-min`}
                label={text.min}
                value={column.min}
                hasDecimals
                onChange={(min) => write({ min }, 'min')}
              />
              <NumberProperty
                id={`${place}-max`}
                label={text.max}
                value={column.max}
                hasDecimals
                onChange={(max) => write({ max }, 'max')}
              />
            </Pair>
          </>
        ),
      }
    case 'date':
    case 'time': {
      const Field = column.type === 'date' ? DateProperty : TimeProperty
      return {
        title: titled(own[column.type]),
        said: '',
        isToBeDone: false,
        fields: (
          <Pair help={text[`${column.type}Help`]}>
            <Field
              id={`${place}-min`}
              label={text.from}
              value={column.min}
              onChange={(min) => write({ min }, 'min')}
            />
            <Field
              id={`${place}-max`}
              label={text.to}
              value={column.max}
              onChange={(max) => write({ max }, 'max')}
            />
          </Pair>
        ),
      }
    }
    case 'choice':
      return {
        title: titled(text.options.title),
        said: own.options(column.options.length),
        isToBeDone: column.options.every(({ label }) => !label.trim()),
        fields: (
          <ListProperty
            names={{ ...text.options, id: `${place}-options` }}
            items={column.options}
            newItem={newOption}
            fieldOf={ids.option}
            help={text.optionsHelp}
            onChange={(options, field) => write({ options }, field)}
          />
        ),
      }
    case 'identity':
      return {
        title: titled(text.passport),
        said: column.passport ? own.yes : own.no,
        isToBeDone: false,
        fields: (
          <CheckProperty
            label={text.passport}
            help={text.passportHelp}
            isChecked={column.passport ?? false}
            onChange={(isAccepted) => write({ passport: isAccepted || undefined })}
          />
        ),
      }
    default:
      return undefined
  }
}
