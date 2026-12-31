import type { Option, Summary } from '@kforms/core'
import { imageAddress } from '../fill/picture.tsx'
import { messages } from '../messages.ts'
import { OnlyFormulas } from '../pages/answer-list.tsx'
import { amount, barLength, most, percentage } from './amounts.ts'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './tally.tsx'

const text = messages.results

/** With more, they go in columns, and all the width is for them. */
export const manyOptions = 12

/** How many people have chosen each option. */
export function Bars({ summary, question, answered, labelledBy }: ChartProps<'options'>) {
  const { options, isSeveral } = summary
  const isMany = options.length > manyOptions
  const known = new Map(
    question && 'options' in question ? question.options.map((option) => [option.id, option as Option]) : [],
  )
  // Of a long list, none is near all of the people: the longest bar is the one that is chosen the most.
  const total = isMany ? most(options.map(({ count }) => count)) : answered
  return (
    <>
      {isSeveral && <p className="tally__note">{text.several}</p>}
      <ChartTable
        className={isMany ? 'bars bars--many' : 'bars'}
        labelledBy={labelledBy}
        headings={
          <>
            <Heading>{text.option}</Heading>
            <Heading>{text.answers}</Heading>
            <Heading>{text.percentage}</Heading>
          </>
        }
      >
        {options.map((option) => (
          <Row key={option.id}>
            <RowName>
              <OptionName option={option} known={known.get(option.id)} />
              <svg className="bars__bar" aria-hidden="true">
                {!isMany && <rect className="bars__rest" width="100%" height="100%" />}
                <rect width={barLength(option.count, total)} height="100%" />
              </svg>
            </RowName>
            <Cell>{amount(option.count)}</Cell>
            <Cell>{percentage(option.count, answered)}</Cell>
          </Row>
        ))}
      </ChartTable>
    </>
  )
}

type Counted = Extract<Summary, { kind: 'options' }>['options'][number]

function OptionName({ option, known }: { option: Counted; known: Option | undefined }) {
  const name = (
    <span>
      <OnlyFormulas text={option.label} marks={known?.format?.label} />
      <Gone {...option} />
    </span>
  )
  if (!known?.image) return name
  return (
    <span className="bars__image">
      <img src={imageAddress(known.image)} alt="" width={known.image.width} height={known.image.height} />
      {name}
    </span>
  )
}

/** Somebody chose it, and then it was removed from the form. */
export const Gone = ({ isGone }: { isGone?: boolean }) =>
  isGone && (
    <>
      {' '}
      <span className="gone">{text.gone}</span>
    </>
  )
