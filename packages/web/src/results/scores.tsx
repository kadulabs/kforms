import type { QuizResults } from '@kforms/api'
import { type Hits, hitsOf, type ScoreSummary } from '@kforms/core'
import { TallyBox } from './chart.tsx'
import { Columns, Figure, Figures } from './columns.tsx'
import { useReader } from './reader.tsx'
import { Splits } from './splits.tsx'

/** Of a questionnaire: its scores, and how many people have each question right. */
export function Scores({ quiz: { scores, complete, pending, hits } }: { quiz: QuizResults }) {
  const { text } = useReader()
  const answered = hits.filter((each) => hitsOf(each) > 0)
  if (!scores && answered.length === 0) return null
  return (
    <section className="block block--tallies" aria-labelledby="scores">
      <h3 className="block__title" id="scores">
        {text.quiz.title}
      </h3>
      <div className="tallies">
        {scores && <Spread scores={scores} complete={complete} />}
        {answered.length > 0 && <AllHits hits={answered} isPartial={pending > 0} />}
      </div>
    </section>
  )
}

/** How many people have each score. */
function Spread({ scores, complete }: { scores: ScoreSummary; complete: number }) {
  const { text, amount } = useReader()
  const { most, isShare, average, median, min, max, groups } = scores
  const written = (score: number) => (isShare ? text.percent(amount(score, 1)) : amount(score, 2))
  // One that begins and ends in different ones says more.
  const example = groups.findLast(({ from, to }) => from <= median && from < to)
  const id = 'spread'
  return (
    <TallyBox
      label={text.quiz.scores}
      level={4}
      count={text.count(complete)}
      isWide
      question={undefined}
      labelledBy={id}
    >
      <div className="tally__body">
        <Figures>
          <Figure isMain name={isShare ? text.quiz.ofShare : text.quiz.of(amount(most, 2))}>
            {written(average)}
          </Figure>
          <Figure name={text.median}>{written(median)}</Figure>
          <Figure name={text.quiz.lowest}>{written(min)}</Figure>
          <Figure name={text.quiz.highest}>{written(max)}</Figure>
        </Figures>
        <Columns
          kind="joined"
          labelledBy={id}
          heading={text.quiz.score}
          columns={groups.map(({ from, count }) => ({ key: from, label: amount(from, 2), count }))}
        />
      </div>
      {example && (
        <p className="tally__note">{text.quiz.eachColumn(amount(example.from, 2), amount(example.to, 2))}</p>
      )}
    </TallyBox>
  )
}

const verdicts = ['right', 'partly', 'wrong', 'blank'] as const

function AllHits({ hits, isPartial }: { hits: Hits[]; isPartial: boolean }) {
  const { text } = useReader()
  const seen = verdicts.filter((verdict) => verdict !== 'blank' || hits.some(({ blank }) => blank > 0))
  const id = 'hits'
  return (
    <TallyBox label={text.quiz.hits} level={4} count={undefined} isWide question={undefined} labelledBy={id}>
      <Splits
        kind="marks"
        labelledBy={id}
        question={undefined}
        answered={0}
        summary={{
          kind: 'rows',
          options: seen.map((verdict) => ({ id: verdict, label: text.quiz.verdicts[verdict] })),
          rows: hits.map((each) => ({
            id: each.id,
            label: each.label,
            ...(each.isGone && { isGone: true }),
            count: hitsOf(each),
            counts: seen.map((verdict) => each[verdict]),
          })),
        }}
      />
      {isPartial && <p className="tally__note">{text.quiz.onlyCorrected}</p>}
    </TallyBox>
  )
}
