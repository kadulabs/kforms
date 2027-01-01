import {
  canCalculate,
  type ColumnType,
  columnTypeNames,
  everyPage,
  longestUnit,
  mostTableColumns,
  newColumn,
  newOption,
  type Question,
  questionsOf,
  rowCalculationOf,
  type TableColumn,
} from '@kaduforms/core'
import { type ReactNode, useMemo, useState } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { usableBefore } from './branches.ts'
import { CalculationField } from './calculation-field.tsx'
import { useEditor } from './context.ts'
import { CheckProperty, DateProperty, NumberProperty, Pair, TextProperty, TimeProperty } from './fields.tsx'
import { formulaNames, isUsable, type Table } from './formula-names.ts'
import { ids } from './ids.ts'
import { ListProperty } from './options.tsx'

const text = messages.edit.properties.question
const own = text.column
const calculationWords = messages.edit.calculation

interface Props {
  table: Table
  /** `field` is where it was written, to undo at once what is written without a pause. */
  onChange: (columns: TableColumn[], field?: string) => void
}

/** The columns of a table: the name of each one, and what is written in it. */
export const ColumnsProperty = ({ table, onChange }: Props) => {
  const { columns } = table
  return (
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
          table={table}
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
}

interface ColumnProps {
  table: Table
  column: TableColumn
  name: string
  onChange: (column: TableColumn, field?: string) => void
}

function ColumnProperties({ table, column, name, onChange }: ColumnProps) {
  const { id, label, type, required = false } = column
  const calculation = rowCalculationOf(column)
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
          onChange={({ target }) => {
            const next = newColumn(target.value as ColumnType, label)
            const isStill = calculation && canCalculate(next as Question)
            onChange({
              ...next,
              id,
              ...(required && { required }),
              ...(isStill && { calculation }),
            } as TableColumn)
          }}
        >
          {columnTypeNames.map((each) => (
            <option key={each} value={each}>
              {messages.edit.types[each].name}
            </option>
          ))}
        </select>
        {!calculation && (
          <Mark
            label={text.required}
            of={name}
            isChecked={required}
            onChange={(isRequired) => write({ required: isRequired || undefined })}
          />
        )}
        {canCalculate(column as Question) && (
          <Mark
            label={own.isCalculated}
            of={name}
            isChecked={calculation !== undefined}
            onChange={(isNow) =>
              write(
                isNow
                  ? {
                      required: undefined,
                      calculation: { formula: '' },
                      ...(type === 'number' && { decimals: column.decimals ?? 2 }),
                    }
                  : { calculation: undefined },
              )
            }
          />
        )}
      </div>
      {calculation && (
        <RowCalculationProperty
          table={table}
          column={column}
          name={name}
          formula={calculation.formula}
          onChange={(formula, field) => write({ calculation: { formula } }, field)}
        />
      )}
      {details && (
        // Of another type, it is another one.
        <Details key={type} title={details.title(name)} said={details.said} startsOpen={details.isToBeDone}>
          {details.fields}
        </Details>
      )}
    </div>
  )
}

interface MarkProps {
  label: string
  /** The column, for who does not see where it is. */
  of: string
  isChecked: boolean
  onChange: (isChecked: boolean) => void
}

const Mark = ({ label, of, isChecked, onChange }: MarkProps) => (
  <label className="option">
    <input
      className="option__mark"
      type="checkbox"
      checked={isChecked}
      onChange={({ target }) => onChange(target.checked)}
    />
    <span>
      {label}
      <span className="visually-hidden"> «{of}»</span>
    </span>
  </label>
)

interface RowCalculationProps {
  table: Table
  column: TableColumn
  name: string
  formula: string
  onChange: (formula: string, field?: string) => void
}

/** How a column is calculated, with the ones of its row that go before and with the questions that go before the table. */
function RowCalculationProperty({ table, column, name, formula, onChange }: RowCalculationProps) {
  const { state, problems } = useEditor()
  const { form } = state
  const names = useMemo(() => formulaNames(form, table), [form, table])
  const columns = table.columns as Question[]
  const before = columns.slice(0, table.columns.indexOf(column))
  const found = problems.get(table.id)?.column
  return (
    <div className="calculation" role="group" aria-label={`${own.isCalculated} «${name}»`}>
      <CalculationField
        id={ids.formulaOf(column.id)}
        result={column as Question}
        formula={formula}
        names={names}
        help={calculationWords.inRow.howHelp}
        problem={found?.id === column.id ? found.what : undefined}
        sources={[
          { title: calculationWords.inRow.columns, questions: before.filter(isUsable) },
          { title: calculationWords.inRow.questions, questions: usableBefore(form, table.id) },
        ]}
        all={[...columns, ...questionsOf(everyPage(form))]}
        words={{ add: calculationWords.inRow.add, noQuestions: calculationWords.inRow.none }}
        onChange={onChange}
      />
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
