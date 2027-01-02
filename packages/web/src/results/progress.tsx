import { type Progress, seesSubmissions } from '@kaduforms/api'
import { type Compared, type Question, stateName } from '@kaduforms/core'
import { Link } from 'react-router'
import { inboxAddress } from '../inbox/inbox-page.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { most } from './amounts.ts'
import { Bars } from './bars.tsx'
import { TallyBox } from './chart.tsx'
import { Columns, columnsOf, Days, Numbers } from './columns.tsx'
import { Averages, Shares } from './compared.tsx'
import { isFiltering, useFilter } from './filter.ts'
import { dayLabels } from './labels.tsx'
import { useReader } from './reader.tsx'

const text = messages.results.progress

/** The days that they take are summarized as the answers to a question that asks for a number. */
const inDays = { type: 'number', unit: text.workingDays } as Question

type Requests = NonNullable<Progress['requests']>
type RequestsProgress = Progress & { requests: Requests }

/** When what a form receives has arrived. In only one day, it says nothing. */
export function Arrivals({ arrivals, total }: { arrivals: Progress['arrivals']; total: number }) {
  if (arrivals.min === arrivals.max) return null
  return (
    <section className="block block--tallies" aria-labelledby="arrivals">
      <h3 className="block__title" id="arrivals">
        {text.arrivals}
      </h3>
      <div className="tallies">
        <div className="tally tally--wide">
          <Days summary={arrivals} question={undefined} answered={total} labelledBy="arrivals" />
        </div>
      </div>
    </section>
  )
}

interface ArrivalsProps {
  arrivals: Progress['arrivals']
  total: number
  labelledBy: string
}

/** The same, among other charts. */
export const ArrivalsBox = ({ arrivals, total, labelledBy }: ArrivalsProps) => (
  <TallyBox
    label={text.arrivals}
    level={4}
    count={undefined}
    isWide
    question={undefined}
    labelledBy={labelledBy}
  >
    <Days summary={arrivals} question={undefined} answered={total} labelledBy={labelledBy} />
  </TallyBox>
)

/** Of a request: in which state they are, how long they take, and whether more of them arrive than are resolved. */
export function RequestProgress({ progress }: { progress: RequestsProgress }) {
  const { arrivals, requests } = progress
  const { compared, resolved } = requests
  return (
    <section className="block block--tallies" aria-labelledby="progress">
      <h3 className="block__title" id="progress">
        {text.title}
      </h3>
      <div className="tallies">
        <StatesBox requests={requests} compared={compared} labelledBy="states" />
        <TimeBox resolved={resolved} compared={resolved?.compared} labelledBy="time" />
        {arrivals.min !== arrivals.max && <PaceBox progress={progress} labelledBy="pace" />}
      </div>
    </section>
  )
}

interface BoxProps {
  /** What each group has, if they are compared. */
  compared: Compared | undefined
  labelledBy: string
}

/** How many there are in each state. */
export function StatesBox({ requests, compared, labelledBy }: BoxProps & { requests: Requests }) {
  const { slug, role } = useManagedForm()
  const { filter } = useFilter()
  const { states, toReview, waiting = 0 } = requests
  const total = states.reduce((sum, { count }) => sum + count, 0)
  return (
    <TallyBox
      label={text.states}
      level={4}
      count={undefined}
      isWide={compared !== undefined}
      question={undefined}
      labelledBy={labelledBy}
    >
      {compared ? (
        <Shares compared={compared} labelledBy={labelledBy} />
      ) : (
        <Bars
          summary={{
            kind: 'options',
            isSeveral: false,
            options: states.map((state) => ({
              id: state.id,
              label: stateName(state),
              count: state.count,
            })),
          }}
          heading={text.state}
          question={undefined}
          answered={total}
          labelledBy={labelledBy}
        />
      )}
      <p className="tally__note">
        {toReview === 0 ? (
          text.noneToReview
        ) : (
          <>
            {text.waiting(toReview, waiting)} {/* There are all of them, and not only these ones. */}
            {!isFiltering(filter) && seesSubmissions(role) && (
              <Link to={inboxAddress(slug)}>{text.review(toReview)}</Link>
            )}
          </>
        )}
      </p>
    </TallyBox>
  )
}

/** How many days of work it takes to resolve them. */
export function TimeBox({ resolved, compared, labelledBy }: BoxProps & { resolved: Requests['resolved'] }) {
  const { filter } = useFilter()
  const { amount } = useReader()
  return (
    <TallyBox
      label={text.time}
      level={4}
      count={resolved && text.resolved(resolved.total)}
      isWide={compared !== undefined}
      question={undefined}
      labelledBy={labelledBy}
    >
      {resolved ? (
        <>
          {compared ? (
            <Averages
              compared={compared}
              labelledBy={labelledBy}
              heading={text.averageDays}
              write={(average) => amount(average, 1)}
            />
          ) : resolved.total === 1 ? (
            <p>{text.onlyOne(resolved.days.min)}</p>
          ) : (
            <Numbers
              summary={resolved.days}
              question={inDays}
              answered={resolved.total}
              labelledBy={labelledBy}
            />
          )}
          <p className="tally__note">
            {text.aboutTime} {(filter.from || filter.to) && text.resolvedThen}
          </p>
        </>
      ) : (
        <p className="tally__none">{filter.from || filter.to ? text.noneResolvedThen : text.noneResolved}</p>
      )}
    </TallyBox>
  )
}

/** Two charts with the same days and the same height, one beside the other. */
export function PaceBox({ progress, labelledBy }: { progress: RequestsProgress; labelledBy: string }) {
  const { arrivals, requests } = progress
  const out = requests.resolved?.groups ?? []
  const reader = useReader()
  const { heading, labels, note } = dayLabels(arrivals, reader)
  const charts = [
    { id: `${labelledBy}-in`, name: text.in, groups: arrivals.groups },
    {
      id: `${labelledBy}-out`,
      name: text.out,
      groups: arrivals.groups.map((group, index) => ({ ...group, count: out[index] ?? 0 })),
    },
  ]
  const highest = most(charts.flatMap(({ groups }) => groups.map(({ count }) => count)))
  return (
    <TallyBox
      label={text.inAndOut}
      level={4}
      count={undefined}
      isWide
      question={undefined}
      labelledBy={labelledBy}
    >
      <div className="tally__pair">
        {charts.map(({ id, name, groups }) => (
          <div key={id}>
            <h5 className="tally__part" id={id}>
              {name}
            </h5>
            <Columns
              kind="joined"
              labelledBy={id}
              heading={heading}
              columns={columnsOf(groups, labels)}
              highest={highest}
            />
          </div>
        ))}
      </div>
      {note && <p className="tally__note">{note}</p>}
    </TallyBox>
  )
}
