import type { QuizResults } from '@kaduforms/api'
import { type Hits, hitsOf, type SafeQuiz, type SafeScores, type ScoreSummary } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { Bars } from './bars.tsx'
import { TallyBox } from './chart.tsx'
import { Columns, columnsOf, Figure, Figures } from './columns.tsx'
import { useReader } from './reader.tsx'
import { Splits } from './splits.tsx'
import { UntoldNote } from './untold.tsx'

interface ScoresProps {
  quiz: QuizResults
  /** What is between the scores and the questions. */
  children?: ReactNode
}

/** The questions that somebody has answered. */
export const answeredIn = ({ hits }: Pick<QuizResults, 'hits'>) => hits.filter((each) => hitsOf(each) > 0)

/** Of a questionnaire: its scores, and how many people have each question right. */
export function Scores({ quiz: { scores, complete, pending, hits }, children }: ScoresProps) {
  const answered = answeredIn({ hits })
  if (!scores && answered.length === 0) return null
  return (
    <Box level={3}>
      {scores && <Spread scores={{ ...scores, complete }} level={4} />}
      {children}
      {answered.length > 0 && <AllHits hits={answered} isPartial={pending > 0} />}
    </Box>
  )
}

/** The same for anybody: only what does not say which one somebody has. */
export function PublicScores({ quiz: { scores, hits } }: { quiz: SafeQuiz }) {
  if (!scores && !hits) return null
  return (
    <Box level={2}>
      {scores && <Spread scores={scores} level={3} />}
      {hits && <RightShares hits={hits} />}
    </Box>
  )
}

function Box({ level, children }: { level: 2 | 3; children: ReactNode }) {
  const { text } = useReader()
  const Heading = `h${level}` as const
  return (
    <section className="block block--tallies" aria-labelledby="scores">
      <Heading className="block__title" id="scores">
        {text.quiz.title}
      </Heading>
      <div className="tallies">{children}</div>
    </section>
  )
}

interface SpreadProps {
  scores: SafeScores & Partial<Pick<ScoreSummary, 'min' | 'max'>>
  level: 3 | 4
  labelledBy?: string
}

/** How many people have each score. */
export function Spread({ scores, level, labelledBy: id = 'spread' }: SpreadProps) {
  const { text, amount } = useReader()
  const { most, isShare, average, median, min, max, groups, complete } = scores
  const written = (score: number) => (isShare ? text.percent(amount(score, 1)) : amount(score, 2))
  // One that begins and ends in different ones says more.
  const example = groups
    .flatMap(({ from, to }) => (from !== undefined && to !== undefined && from < to ? [{ from, to }] : []))
    .findLast(({ from }, index) => index === 0 || from <= median)
  const labels = groups.map(({ from, to }) =>
    from === undefined
      ? text.upTo(amount(to!, 2))
      : to === undefined
        ? text.orMore(amount(from, 2))
        : amount(from, 2),
  )
  return (
    <TallyBox
      label={text.quiz.scores}
      level={level}
      count={text.count(complete)}
      isWide
      question={undefined}
      labelledBy={id}
    >
      <div className="tally__body">
        <Figures>
          {average !== undefined && (
            <Figure isMain name={isShare ? text.quiz.ofShare : text.quiz.of(amount(most, 2))}>
              {written(average)}
            </Figure>
          )}
          <Figure name={text.median}>{written(median)}</Figure>
          {min !== undefined && <Figure name={text.quiz.lowest}>{written(min)}</Figure>}
          {max !== undefined && <Figure name={text.quiz.highest}>{written(max)}</Figure>}
        </Figures>
        <Columns
          kind="joined"
          labelledBy={id}
          heading={text.quiz.score}
          columns={columnsOf(groups, labels)}
        />
      </div>
      {example && (
        <p className="tally__note">{text.quiz.eachColumn(amount(example.from, 2), amount(example.to, 2))}</p>
      )}
      <UntoldNote of={groups.map(({ count }) => count)} />
    </TallyBox>
  )
}

const verdicts = ['right', 'partly', 'wrong', 'blank'] as const

interface HitsProps {
  hits: Hits[]
  isPartial: boolean
  labelledBy?: string
}

/** How many people have each question right, or a part of it. */
export function AllHits({ hits, isPartial, labelledBy: id = 'hits' }: HitsProps) {
  const { text } = useReader()
  const seen = verdicts.filter((verdict) => verdict !== 'blank' || hits.some(({ blank }) => blank > 0))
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

/** Only how many people have each question right. The rest would say too much of few people. */
function RightShares({ hits }: { hits: NonNullable<SafeQuiz['hits']> }) {
  const { text } = useReader()
  const id = 'hits'
  return (
    <TallyBox label={text.quiz.hits} level={3} count={undefined} isWide question={undefined} labelledBy={id}>
      <Bars
        summary={{
          kind: 'options',
          isSeveral: false,
          options: hits.map((each) => ({ id: each.id, label: each.label, count: each.right })),
        }}
        of={new Map(hits.map((each) => [each.id, each.answered]))}
        heading={text.quiz.question}
        question={undefined}
        answered={0}
        labelledBy={id}
      />
    </TallyBox>
  )
}
