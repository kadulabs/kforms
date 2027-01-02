import { type Progress, seesSubmissions } from '@kaduforms/api'
import { type Question, stateName } from '@kaduforms/core'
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

/** Of a request: in which state they are, how long they take, and whether more of them arrive than are resolved. */
export function RequestProgress({ progress }: { progress: Progress & { requests: Requests } }) {
  const { slug, role } = useManagedForm()
  const { filter } = useFilter()
  const { amount } = useReader()
  const { arrivals, requests } = progress
  const { states, compared, toReview, waiting = 0, resolved } = requests
  const total = states.reduce((sum, { count }) => sum + count, 0)
  return (
    <section className="block block--tallies" aria-labelledby="progress">
      <h3 className="block__title" id="progress">
        {text.title}
      </h3>
      <div className="tallies">
        <TallyBox
          label={text.states}
          level={4}
          count={undefined}
          isWide={compared !== undefined}
          question={undefined}
          labelledBy="states"
        >
          {compared ? (
            <Shares compared={compared} labelledBy="states" />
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
              labelledBy="states"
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
        <TallyBox
          label={text.time}
          level={4}
          count={resolved && text.resolved(resolved.total)}
          isWide={resolved?.compared !== undefined}
          question={undefined}
          labelledBy="time"
        >
          {resolved ? (
            <>
              {resolved.compared ? (
                <Averages
                  compared={resolved.compared}
                  labelledBy="time"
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
                  labelledBy="time"
                />
              )}
              <p className="tally__note">
                {text.aboutTime} {(filter.from || filter.to) && text.resolvedThen}
              </p>
            </>
          ) : (
            <p className="tally__none">
              {filter.from || filter.to ? text.noneResolvedThen : text.noneResolved}
            </p>
          )}
        </TallyBox>
        {arrivals.min !== arrivals.max && <InAndOut arrivals={arrivals} out={resolved?.groups ?? []} />}
      </div>
    </section>
  )
}

/** Two charts with the same days and the same height, one beside the other. */
function InAndOut({ arrivals, out }: { arrivals: Progress['arrivals']; out: number[] }) {
  const reader = useReader()
  const { heading, labels, note } = dayLabels(arrivals, reader)
  const charts = [
    { id: 'in', name: text.in, groups: arrivals.groups },
    {
      id: 'out',
      name: text.out,
      groups: arrivals.groups.map((group, index) => ({ ...group, count: out[index] ?? 0 })),
    },
  ]
  const highest = most(charts.flatMap(({ groups }) => groups.map(({ count }) => count)))
  return (
    <TallyBox label={text.inAndOut} level={4} count={undefined} isWide question={undefined} labelledBy="pace">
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
