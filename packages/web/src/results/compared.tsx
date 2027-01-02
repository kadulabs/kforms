import type { QuizResults } from '@kaduforms/api'
import { type Compared, formatAmount, isMoney, type Question, scaleOf } from '@kaduforms/core'
import { createContext, type ReactNode, use } from 'react'
import { messages } from '../messages.ts'
import { barLength } from './amounts.ts'
import { Gone } from './bars.tsx'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import { TallyBox } from './chart.tsx'
import { groupsOfMarks } from './columns.tsx'
import { useReader } from './reader.tsx'
import { Splits } from './splits.tsx'
import type { ResultWords } from './words/es.ts'

const text = messages.results.compare

/** The question whose answers make the groups, as it is in the form. */
const Context = createContext<Question | undefined>(undefined)
export const ComparedBy = Context

/** If that question is only the one of this chart, and has to be said in it. */
const OwnContext = createContext(false)
export const ComparedOnItsOwn = OwnContext

const SaidQuestion = () => {
  const by = use(Context)
  return use(OwnContext) && by && <p className="tally__note">{text.inGroups(by.label)}</p>
}

interface Props {
  compared: Compared
  labelledBy: string
}

/** The groups that are not told to who sees no submissions. */
const Few = ({ few }: { few: number | undefined }) => few && <p className="tally__note">{text.few(few)}</p>

/** What each group has answered to a question with options or with levels: one row for each group. */
export function Shares({ compared, labelledBy }: Props) {
  const by = use(Context)
  const { isSeveral = false, hidden = 0, few, options, groups } = compared
  const { text: words, amount } = useReader()
  const averages = groups.flatMap(({ average }) => (average === undefined ? [] : [amount(average, 1)]))
  const scores = groups.flatMap(({ score }) =>
    score === undefined ? [] : [score > 0 ? `+${score}` : amount(score)],
  )
  if (groups.length === 0) return <Few few={few} />
  return (
    <>
      <SaidQuestion />
      {isSeveral && (
        <p className="tally__note">
          {words.several} {hidden > 0 && text.onlyMost(options.length)}
        </p>
      )}
      <Splits
        summary={{
          kind: 'rows',
          options: options.map((option) => ({ ...option, label: nameOfOption(option, words), count: 0 })),
          rows: groups.map((group) => ({ ...group, label: nameOfGroup(group, by) })),
        }}
        question={undefined}
        answered={0}
        labelledBy={labelledBy}
        rowHeading={by?.label ?? text.group}
        isCounted
        isSeveral={isSeveral}
        figures={
          averages.length > 0
            ? { heading: words.average, unit: words.onAverage, all: averages }
            : scores.length > 0
              ? { heading: text.index, unit: text.ofIndex, all: scores }
              : undefined
        }
      />
      <Few few={few} />
    </>
  )
}

interface AveragesProps extends Props {
  /** What the numbers are, if it is said in the heading: «Nota media». */
  heading: string
  write: (average: number) => string
  /** If their sum means something. */
  writeTotal?: (total: number) => string
}

/** A number of each group, on average. */
export function Averages({
  compared: { groups, few },
  labelledBy,
  heading,
  write,
  writeTotal,
}: AveragesProps) {
  const by = use(Context)
  const { text: words, amount } = useReader()
  const all = groups.map(({ average = 0 }) => average)
  const highest = Math.max(...all)
  // From zero, and there is nothing to draw of one that is under it.
  const isDrawn = highest > 0 && all.every((average) => average >= 0)
  if (groups.length === 0) return <Few few={few} />
  return (
    <>
      <SaidQuestion />
      <ChartTable
        className={writeTotal ? 'bars averages averages--total' : 'bars averages'}
        labelledBy={labelledBy}
        hasHeadings
        headings={
          <>
            <Heading>
              <span className="visually-hidden">{by?.label ?? text.group}</span>
            </Heading>
            <Heading>{heading}</Heading>
            {writeTotal && <Heading>{text.total}</Heading>}
            <Heading>{words.people}</Heading>
          </>
        }
      >
        {groups.map((group) => {
          const { id, isGone, count, average = 0, total = 0 } = group
          return (
            <Row key={id}>
              <RowName>
                <span>
                  {nameOfGroup(group, by)}
                  <Gone isGone={isGone ?? false} />
                </span>
                {isDrawn && (
                  <svg className="bars__bar" aria-hidden="true">
                    <rect className="bars__rest" width="100%" height="100%" />
                    <rect width={barLength(average, highest)} height="100%" />
                  </svg>
                )}
              </RowName>
              <Cell>
                {write(average)} <Unit>{words.onAverage}</Unit>
              </Cell>
              {writeTotal && (
                <Cell>
                  {writeTotal(total)} <Unit>{text.ofTotal}</Unit>
                </Cell>
              )}
              <Cell>
                {amount(count)} <Unit>{words.unitOfPeople(count)}</Unit>
              </Cell>
            </Row>
          )
        })}
      </ChartTable>
      <Few few={few} />
    </>
  )
}

/** What a number is, where its heading cannot be seen. */
const Unit = ({ children }: { children: string }) => (
  <span className="averages__unit" aria-hidden="true">
    {children}
  </span>
)

/** The average score of each group of a questionnaire. */
export function ScoresOfGroups({
  scores,
  compared,
  labelledBy,
}: Props & { scores: NonNullable<QuizResults['scores']> }) {
  const { text: words, amount } = useReader()
  return (
    <TallyBox
      label={text.scores}
      level={4}
      count={undefined}
      isWide
      question={undefined}
      labelledBy={labelledBy}
    >
      <Averages
        compared={compared}
        labelledBy={labelledBy}
        heading={words.quiz.score}
        write={(average) => (scores.isShare ? words.percent(amount(average, 1)) : amount(average, 2))}
      />
    </TallyBox>
  )
}

/** What each group has answered to a question, whatever it asks for. */
export function ComparedAnswers({
  question,
  ...props
}: Props & { question: Question | undefined }): ReactNode {
  const { text: words } = useReader()
  if (props.compared.options.length > 0) return <Shares {...props} />
  const { unit, decimals = 0 } = question?.type === 'number' ? question : {}
  const write = (digits: number) => (value: number) =>
    formatAmount(Number(value.toFixed(isMoney(unit) ? Math.max(2, decimals) : digits)), unit, words.language)
  return <Averages {...props} heading={words.average} write={write(decimals + 1)} writeTotal={write(6)} />
}

function nameOfGroup({ id, label, isSilent }: Compared['groups'][number], by: Question | undefined): string {
  if (isSilent) return text.silent
  if (label === '') return text.rest
  const scale = by && scaleOf(by)
  return scale ? text.level(id, scale.last) : label
}

function nameOfOption({ id, label }: Compared['options'][number], { groups }: ResultWords): string {
  if (id === '') return text.rest
  const group = groupsOfMarks.find(({ name }) => name === id && label === '')
  return group ? groups[group.name].name : label
}
