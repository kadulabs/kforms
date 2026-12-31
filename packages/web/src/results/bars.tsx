import { formatYesNo, isUntold, type Option, type Question, type SafeSummary } from '@kforms/core'
import { imageAddress } from '../fill/picture.tsx'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { barLength, known, most } from './amounts.ts'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { useReader } from './reader.tsx'

/** With more, they go in columns, and all the width is for them. */
export const manyOptions = 12

/** How many people have chosen each option. */
export function Bars({ summary, question, answered, labelledBy }: ChartProps<'options'>) {
  const { text, amount, percentage } = useReader()
  const { options, isSeveral } = summary
  const isMany = options.length > manyOptions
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
              <OptionName option={option} question={question} />
              <svg className="bars__bar" aria-hidden="true">
                {isUntold(option.count) ? (
                  <line className="bars__untold" x2="100%" y1="50%" y2="50%" />
                ) : (
                  <>
                    {!isMany && <rect className="bars__rest" width="100%" height="100%" />}
                    <rect width={barLength(known(option.count), total)} height="100%" />
                  </>
                )}
              </svg>
            </RowName>
            {isUntold(option.count) ? (
              <Cell className="untold" span={2}>
                {text.untold[option.count]}
              </Cell>
            ) : (
              <>
                <Cell>{amount(option.count)}</Cell>
                <Cell>{percentage(option.count, answered)}</Cell>
              </>
            )}
          </Row>
        ))}
      </ChartTable>
      {options.some(({ count }) => count === 'kept') && <p className="tally__note">{text.untold.why}</p>}
    </>
  )
}

interface OptionNameProps {
  option: Extract<SafeSummary, { kind: 'options' }>['options'][number]
  question: Question | undefined
}

function OptionName({ option, question }: OptionNameProps) {
  const { text } = useReader()
  // Nobody has written a yes nor a no in the form: they are in the language of who reads them.
  const label = question?.type === 'yes-no' ? formatYesNo(option.id === 'yes', text.language) : option.label
  const own: Option | undefined =
    question && 'options' in question ? question.options.find(({ id }) => id === option.id) : undefined
  const name = (
    <span>
      <OnlyFormulas text={label} marks={own?.format?.label} />
      <Gone {...option} />
    </span>
  )
  if (!own?.image) return name
  return (
    <span className="bars__image">
      <img src={imageAddress(own.image)} alt="" width={own.image.width} height={own.image.height} />
      {name}
    </span>
  )
}

/** Somebody chose it, and then it was removed from the form. */
export function Gone({ isGone }: { isGone?: boolean }) {
  const { text } = useReader()
  return (
    isGone && (
      <>
        {' '}
        <span className="gone">{text.gone}</span>
      </>
    )
  )
}
