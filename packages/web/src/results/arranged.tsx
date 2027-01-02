import type { FilledLayout, Results } from '@kaduforms/api'
import { questionsOf, scoredIn } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { TallyBox } from './chart.tsx'
import { ComparedBy, ComparedOnItsOwn, ScoresOfGroups } from './compared.tsx'
import { ArrivalsBox, PaceBox, StatesBox, TimeBox } from './progress.tsx'
import { AllHits, answeredIn, Spread } from './scores.tsx'
import { Tally } from './tally.tsx'

const text = messages.results.layout

type Chart = FilledLayout['parts'][number]['charts'][number]

/** The charts that somebody has chosen, in their parts. */
export const ArrangedSummary = ({ results, layout }: { results: Results; layout: FilledLayout }) =>
  layout.parts.map(({ title, charts }, index) => {
    const id = `part-${index + 1}`
    return (
      <section key={id} className="block block--tallies" aria-labelledby={id}>
        <h3 className="block__title" id={id}>
          {title || text.untitled}
        </h3>
        <div className="tallies">
          {charts.map((chart, place) => {
            const own = `${id}-${place + 1}`
            return <ArrangedChart key={own} chart={chart} results={results} labelledBy={own} />
          })}
        </div>
      </section>
    )
  })

interface ChartProps {
  chart: Chart
  results: Results
  labelledBy: string
}

/** If all of them are being compared by a question, this one is too. If not, by its own one. */
function ArrangedChart({ chart, results, labelledBy }: ChartProps) {
  const { form, by } = results
  const isOwn = by === undefined
  return (
    <ComparedBy value={questionsOf(form!.pages).find(({ id }) => id === (isOwn ? chart.by : by))}>
      <ComparedOnItsOwn value={isOwn}>
        {chart.about ? (
          <AboutAll about={chart.about} {...{ chart, results, labelledBy, isOwn }} />
        ) : (
          <OfQuestion {...{ chart, results, labelledBy, isOwn }} />
        )}
      </ComparedOnItsOwn>
    </ComparedBy>
  )
}

interface KindProps extends ChartProps {
  isOwn: boolean
}

function OfQuestion({ chart, results: { form, questions }, labelledBy, isOwn }: KindProps) {
  const found = questions.find(({ id, isGone }) => id === chart.question && !isGone)!
  const { compared: ofAll, ...rest } = found
  const compared = isOwn ? chart.compared : ofAll
  return (
    <Tally
      results={{ ...rest, ...(compared && { compared }) }}
      question={questionsOf(form!.pages).find(({ id }) => id === found.id)}
      isScored={scoredIn(form!).some(({ id }) => id === found.id)}
      labelledBy={labelledBy}
    />
  )
}

function AboutAll({
  about,
  chart,
  results: { total, progress, quiz },
  labelledBy,
  isOwn,
}: KindProps & { about: NonNullable<Chart['about']> }) {
  const requests = progress?.requests
  switch (about) {
    case 'arrivals':
      if (!progress || progress.arrivals.min === progress.arrivals.max) break
      return requests ? (
        <PaceBox progress={{ ...progress, requests }} labelledBy={labelledBy} />
      ) : (
        <ArrivalsBox arrivals={progress.arrivals} total={total} labelledBy={labelledBy} />
      )
    case 'states':
      if (!requests) break
      return (
        <StatesBox
          requests={requests}
          compared={isOwn ? chart.compared : requests.compared}
          labelledBy={labelledBy}
        />
      )
    case 'time':
      if (!requests) break
      return (
        <TimeBox
          resolved={requests.resolved}
          compared={isOwn ? chart.compared : requests.resolved?.compared}
          labelledBy={labelledBy}
        />
      )
    case 'scores': {
      if (!quiz?.scores) break
      const compared = isOwn ? chart.compared : quiz.compared
      return compared ? (
        <ScoresOfGroups scores={quiz.scores} compared={compared} labelledBy={labelledBy} />
      ) : (
        <Spread scores={{ ...quiz.scores, complete: quiz.complete }} level={4} labelledBy={labelledBy} />
      )
    }
    case 'hits':
      if (!quiz || answeredIn(quiz).length === 0) break
      return <AllHits hits={answeredIn(quiz)} isPartial={quiz.pending > 0} labelledBy={labelledBy} />
  }
  return (
    <TallyBox
      label={text.about[about].name}
      level={4}
      count={undefined}
      question={undefined}
      labelledBy={labelledBy}
    >
      <p className="tally__none">{text.about[about].none}</p>
    </TallyBox>
  )
}
