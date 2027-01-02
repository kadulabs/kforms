import {
  formatAmount,
  formatAccepted,
  formatYesNo,
  isUntold,
  type Option,
  type Question,
  type SafeSummary,
} from '@kaduforms/core'
import { imageAddress } from '../fill/picture.tsx'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { barLength, known, most } from './amounts.ts'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { Pickable, usePicking } from './picking.tsx'
import { useReader } from './reader.tsx'
import { rightOptions, RightOne } from './right.tsx'

/** With more, they go in columns, and all the width is for them. */
export const manyOptions = 12

interface BarsProps extends ChartProps<'options'> {
  /** The ones that are right, if the question does not say it. */
  right?: string[]
  /** What each row is. If not, an option. */
  heading?: string
  /** How many people there are in each row, if they are not all the ones that have answered. */
  of?: Map<string, number>
}

/** How many people have chosen each option. */
export function Bars({
  summary,
  question,
  answered,
  labelledBy,
  showsRight = false,
  right,
  heading,
  of,
  notes,
}: BarsProps) {
  const isRight = new Set(right ?? (showsRight ? rightOptions(question) : []))
  const { text, amount, percentage } = useReader()
  const picking = usePicking()
  const { options, isSeveral } = summary
  const isMany = !of && options.length > manyOptions
  // Of a long list, none is near all of the people: the longest bar is the one that is chosen the most.
  const longest = isMany ? most(options.map(({ count }) => count)) : undefined
  return (
    <>
      {isSeveral && <p className="tally__note">{text.several}</p>}
      <ChartTable
        className={isMany ? 'bars bars--many' : 'bars'}
        labelledBy={labelledBy}
        headings={
          <>
            <Heading>{heading ?? text.option}</Heading>
            <Heading>{text.answers}</Heading>
            <Heading>{text.percentage}</Heading>
          </>
        }
      >
        {options.map((option) => {
          const total = of?.get(option.id) ?? answered
          return (
            <Row key={option.id} isOut={picking?.isOut([option.id])}>
              <RowName>
                <Pickable answers={[option.id]}>
                  <OptionName
                    option={option}
                    question={question}
                    isRight={isRight.has(option.id)}
                    note={notes?.[option.id]}
                  />
                </Pickable>
                <svg className="bars__bar" aria-hidden="true">
                  {isUntold(option.count) ? (
                    <line className="bars__untold" x2="100%" y1="50%" y2="50%" />
                  ) : (
                    <>
                      {!isMany && <rect className="bars__rest" width="100%" height="100%" />}
                      <rect width={barLength(known(option.count), longest ?? total)} height="100%" />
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
                  <Cell>{percentage(option.count, total)}</Cell>
                </>
              )}
            </Row>
          )
        })}
      </ChartTable>
      {options.some(({ count }) => count === 'kept') && <p className="tally__note">{text.untold.why}</p>}
    </>
  )
}

interface OptionNameProps {
  option: Extract<SafeSummary, { kind: 'options' }>['options'][number]
  question: Question | undefined
  isRight: boolean
  note: string | undefined
}

/** Nobody has written a yes, a no, that it is accepted nor a number in the form: they are in the language of who reads them. */
function labelOf({ id, label }: OptionNameProps['option'], question: Question | undefined, language: string) {
  if (question?.type === 'yes-no') return formatYesNo(id === 'yes', language)
  if (question?.type === 'consent') return formatAccepted(language)
  return question?.type === 'number' ? formatAmount(label, question.unit, language) : label
}

function OptionName({ option, question, isRight, note }: OptionNameProps) {
  const { text } = useReader()
  const label = labelOf(option, question, text.language)
  const own: Option | undefined =
    question && 'options' in question ? question.options.find(({ id }) => id === option.id) : undefined
  const name = (
    <span>
      <OnlyFormulas text={label} marks={own?.format?.label} />
      <Gone {...option} />
      {isRight && <RightOne />}
      {note !== undefined && (
        <>
          {' '}
          <small className="bars__note">{note}</small>
        </>
      )}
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
