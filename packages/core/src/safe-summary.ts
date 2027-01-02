import { type Static, type TSchema, Type } from 'typebox'
import type { Form } from './form.ts'
import { type Question, typeOf } from './questions/index.ts'
import { Counted, type Summary, sum } from './questions/summary.ts'
import { pointsOf, withoutKeys } from './quiz.ts'

// What can be told to anybody of the answers to a question, so that nobody can find out what a person has answered.

/** Of fewer people than these, it is not said how many they are. */
export const fewest = 3
/** With fewer answers than these, nothing is said of a question, and the results of a form are not published. */
export const enoughToPublish = 5
/** With fewer, what has been hidden could be calculated from the average. */
const enoughForAverage = 100

/** They are fewer than three, or none. Or they are more, but with their number the others could be calculated. */
const Untold = Type.Union([Type.Literal('few'), Type.Literal('kept')])
export type Untold = Static<typeof Untold>
export const Amount = Type.Union([Type.Integer({ minimum: 0 }), Untold])
export type Amount = Static<typeof Amount>

const average = Type.Optional(Type.Number())
const levels = Type.Array(Type.Object({ level: Type.Integer(), count: Amount }))
const groupsOf = <End extends TSchema>(End: End) =>
  Type.Array(Type.Object({ from: Type.Optional(End), to: Type.Optional(End), count: Amount }), {
    description:
      'If the first one, or the last one, puts together several, it does not say where it begins, or ends',
  })
const { count: _exact, ...named } = Counted.properties

/** As a `Summary`, but it can leave things without saying. So a `Summary` is one of these too. */
export const SafeSummary = Type.Union([
  Type.Object({
    kind: Type.Literal('options'),
    isSeveral: Type.Boolean(),
    options: Type.Array(Type.Object({ ...named, count: Amount })),
  }),
  Type.Object({ kind: Type.Literal('levels'), average, levels }),
  Type.Object({
    kind: Type.Literal('recommendation'),
    score: Type.Optional(Type.Integer()),
    detractors: Amount,
    passives: Amount,
    promoters: Amount,
    levels,
  }),
  Type.Object({
    kind: Type.Literal('order'),
    last: Type.Integer(),
    options: Type.Array(Type.Object({ ...named, average })),
  }),
  Type.Object({
    kind: Type.Literal('rows'),
    options: Type.Array(Type.Object(named)),
    rows: Type.Array(Type.Object({ ...named, count: Amount, counts: Type.Array(Amount) })),
  }),
  Type.Object({
    kind: Type.Literal('numbers'),
    average,
    median: Type.Number(),
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    groups: groupsOf(Type.Number()),
  }),
  Type.Object({
    kind: Type.Literal('days'),
    min: Type.Optional(Type.String()),
    max: Type.Optional(Type.String()),
    unit: Type.Union([
      Type.Literal('day'),
      Type.Literal('week'),
      Type.Literal('month'),
      Type.Literal('year'),
    ]),
    groups: groupsOf(Type.String()),
  }),
  Type.Object({
    kind: Type.Literal('times'),
    min: Type.Optional(Type.String()),
    max: Type.Optional(Type.String()),
    groups: groupsOf(Type.String()),
  }),
])
export type SafeSummary = Static<typeof SafeSummary>

/** Whether its results can be told. What somebody has written, or a file, can say who it is. */
export const canBePublished = (question: Question): boolean => {
  const { summarize, kind, isOnlyToSend } = typeOf(question)
  return summarize !== undefined && kind !== 'file' && !isOnlyToSend
}

/** Nothing, if nothing can be said. `answered` is how many people have answered the question. */
export function safeSummaryOf(summary: Summary, answered: number): SafeSummary | undefined {
  if (answered < enoughToPublish) return undefined
  switch (summary.kind) {
    case 'options': {
      const { options, isSeveral } = summary
      const counts = isSeveral ? hideNearlyAll(options.map(countOf), answered) : hideFew(options.map(countOf))
      return {
        kind: 'options',
        isSeveral,
        options: options.map((option, index) => ({ ...option, count: counts[index]! })),
      }
    }
    case 'levels': {
      const safe = hideLevels(summary.levels)
      const isAverageSafe = !safe.some(isHidden) || (answered >= enoughForAverage && !safe.every(isHidden))
      return {
        kind: 'levels',
        ...(isAverageSafe && { average: Number(summary.average.toFixed(1)) }),
        levels: safe,
      }
    }
    case 'recommendation':
      return safeRecommendation(summary)
    case 'order':
      return safeOrder(summary)
    case 'rows':
      return {
        kind: 'rows',
        options: summary.options.map(({ count: _count, ...option }) => option),
        rows: summary.rows.map(({ counts, ...row }) =>
          row.count < fewest
            ? { ...row, count: 'few', counts: counts.map(() => 'few') }
            : { ...row, counts: hideFew(counts) },
        ),
      }
    case 'numbers': {
      const { median, average: exact, groups } = summary
      const safe = safeGroups(groups)
      const isWhole = safe.length > 0 && !safe.some(hasNoEnd) && !safe.some(isHidden)
      return { kind: 'numbers', ...(isWhole && { average: exact }), median, groups: safe }
    }
    case 'days':
      return { kind: 'days', unit: summary.unit, groups: safeGroups(summary.groups) }
    case 'times':
      return { kind: 'times', groups: safeGroups(summary.groups) }
    case 'files':
    case 'texts':
      return undefined
  }
}

export const isUntold = (amount: Amount): amount is Untold => typeof amount === 'string'
const isHidden = ({ count }: { count: Amount }) => isUntold(count)
const countOf = ({ count }: { count: number }) => count

/**
 * The amounts, without the ones of fewer than three people. Others are also hidden until the first ones cannot be found out by
 * subtracting from the total.
 */
export function hideFew(counts: number[]): Amount[] {
  const few = counts.filter((count) => count < fewest)
  const told = counts
    .map((count, index) => ({ count, index }))
    .filter(({ count }) => count >= fewest)
    .toSorted((a, b) => a.count - b.count)
  const kept = new Map<number, number>()
  while (told.length > 0 && canBeFound(few, [...kept.values()], told.map(countOf))) {
    const { index, count } = told.shift()!
    kept.set(index, count)
  }
  // With two in each one there is nothing else to hide. If it said that they are fewer than three, it would say that they are two.
  if (few.length === counts.length && canBeFound(few, [], [])) return counts.map(() => 'kept')
  return counts.map((count, index) => (count < fewest ? 'few' : kept.has(index) ? 'kept' : count))
}

/**
 * If each person can choose several, to subtract from the total of one says how many have not chosen it. So it is not told either when
 * those are fewer than three.
 */
const hideNearlyAll = (counts: number[], answered: number): Amount[] =>
  counts.map((count) => (count < fewest ? 'few' : answered - count < fewest ? 'kept' : count))

/** Whether somebody who subtracts could find out that one or two people, or all of them, have given an answer. */
function canBeFound(few: number[], kept: number[], told: number[]): boolean {
  if (few.length === 0) return false
  // If it is only told when it is not all of the people, not telling it says that it is.
  if (told.length === 1 && kept.length === 0) return true
  const hidden = sum(few) + sum(kept)
  // The ones that are kept are at least three, and not more than the smallest one that is told.
  const lowest = kept.length > 0 ? Math.max(0, hidden - kept.length * told[0]!) : hidden
  const highest = Math.min(hidden - kept.length * fewest, few.length * (fewest - 1))
  if (lowest < highest) return false
  // That nobody has given an answer can be known.
  return highest > 0 && (few.length === 1 || highest === few.length * (fewest - 1))
}

type Levels = Extract<Summary, { kind: 'levels' }>['levels']
type SafeLevels = Extract<SafeSummary, { kind: 'levels' }>['levels']

const hideLevels = (all: Levels): SafeLevels => {
  const counts = hideFew(all.map(countOf))
  return all.map(({ level }, index) => ({ level, count: counts[index]! }))
}

/** How many there are in each group is also said, so what is hidden in one could be found out with it. */
function safeRecommendation(summary: Extract<Summary, { kind: 'recommendation' }>): SafeSummary {
  const { score } = summary
  const names = ['detractors', 'passives', 'promoters'] as const
  const counts = hideFew(names.map((name) => summary[name]))
  const parts = [
    summary.levels.filter(({ level }) => level <= 6),
    summary.levels.filter(({ level }) => level > 6 && level < 9),
    summary.levels.filter(({ level }) => level >= 9),
  ]
  const [detractors, passives, promoters] = counts as [Amount, Amount, Amount]
  return {
    kind: 'recommendation',
    ...(!counts.some(isUntold) && { score }),
    detractors,
    passives,
    promoters,
    levels: parts.flatMap((part, index) =>
      isUntold(counts[index]!)
        ? part.map(({ level, count }) => ({ level, count: count < fewest ? 'few' : 'kept' }) as const)
        : hideLevels(part),
    ),
  }
}

/** If one is always the first one, or the last one, the averages would say what each person has put. */
function safeOrder({ last, options }: Extract<Summary, { kind: 'order' }>): SafeSummary {
  const isSafe = options.every(({ average: place }) => place !== 1 && place !== last)
  return {
    kind: 'order',
    last,
    options: options.map(({ average: place, count, ...option }) => ({
      ...option,
      ...(isSafe && place !== undefined && count >= enoughToPublish && { average: Number(place.toFixed(1)) }),
    })),
  }
}

interface Group<End> {
  from?: End
  to?: End
  count: number
}
const hasNoEnd = ({ from, to }: { from?: unknown; to?: unknown }) => from === undefined || to === undefined

/**
 * The first number and the last one are usually of only one person. So the groups of both ends are put together until they have
 * enough people, and then it is not said where they begin or end. Nothing if there are not two groups left.
 */
function safeGroups<End>(groups: Group<End>[]): (Omit<Group<End>, 'count'> & { count: Amount })[] {
  const joined = reversed(joinFirst(reversed(joinFirst(groups))))
  if (joined.length < 2) return []
  const counts = hideFew(joined.map(countOf))
  return joined.map((group, index) => ({ ...group, count: counts[index]! }))
}

function joinFirst<End>(groups: Group<End>[]): Group<End>[] {
  let [last, count] = [0, groups[0]!.count]
  while (count < fewest && last < groups.length - 1) count += groups[++last]!.count
  if (last === 0) return groups
  const { from: _from, ...end } = groups[last]!
  return [{ ...end, count }, ...groups.slice(last + 1)]
}

const reversed = <End>(groups: Group<End>[]): Group<End>[] =>
  groups
    .map(({ from, to, count }) => ({
      ...(to !== undefined && { from: to }),
      ...(from !== undefined && { to: from }),
      count,
    }))
    .toReversed()

/**
 * The form, to see the results of some of its questions: only them, and of each one only what its results need. What it asks and
 * is not published, when each question is seen, and its other languages are not there. Of a questionnaire, which one is right is
 * only there if somebody wants to tell it.
 */
export function formOfResults(form: Form, questions: string[], showsRight = false): Form {
  const isQuiz = showsRight && form.quiz === true
  const { schemaVersion, language, title, look, contact, responsible, pages } = isQuiz
    ? form
    : withoutKeys(form)
  return {
    schemaVersion,
    language,
    title,
    ...(isQuiz && { quiz: true }),
    ...(look && { look }),
    ...(contact !== undefined && { contact }),
    ...(responsible !== undefined && { responsible }),
    pages: pages
      .map(({ id, title: name, blocks }) => ({
        id,
        title: name,
        blocks: blocks
          .map((block) => ({
            id: block.id,
            questions: block.questions
              .filter((question) => questions.includes(question.id))
              .map((question) => ({ ...toldOf(question), ...(isQuiz && rightOf(question)) })),
          }))
          .filter((block) => block.questions.length > 0),
      }))
      .filter(({ blocks }) => blocks.length > 0),
  }
}

/** A closed list: a new property of a question is not published if nobody decides it. */
function toldOf(question: Question): Question {
  const names = ['id', 'type', 'label', 'rows', 'levels', 'symbol', 'lowLabel', 'highLabel', 'unit']
  const told = pick(question, names)
  return {
    ...told,
    ...onlyLabel(question),
    ...('options' in question && {
      options: question.options.map((option) => ({
        ...pick(option, ['id', 'label', 'image', 'asksWhich']),
        ...onlyLabel(option),
      })),
    }),
  } as Question
}
/** Only which one it is: what is said to who chooses each one, and what to look at to correct it, are not told. */
function rightOf(question: Question): object {
  if (!('answerKey' in question) || pointsOf(question) === 0) return {}
  return { points: question.points, answerKey: pick(question.answerKey ?? {}, ['right', 'margin']) }
}
const pick = (from: object, names: string[]) =>
  Object.fromEntries(Object.entries(from).filter(([name]) => names.includes(name)))
const onlyLabel = (of: object) => {
  const label = 'format' in of && (of.format as { label?: unknown } | undefined)?.label
  return label ? { format: { label } } : {}
}
