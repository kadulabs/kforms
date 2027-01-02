import { type Static, Type } from 'typebox'
import type { Answers } from './answers.ts'
import { type Question, typeOf } from './questions/index.ts'
import { Counted, countOf, sum, summarizeNumbers, type Summary, tidy, withGone } from './questions/summary.ts'
import { type Gathered, summaryOf } from './summarize.ts'

// What each group of people says, one beside the other. The groups are the ones that the answers to another question make.

const Count = Type.Integer({ minimum: 0 })

/** One without an identifier is the rest of them, that are too many to be told one by one. */
export const Compared = Type.Object({
  isSeveral: Type.Optional(
    Type.Boolean({
      description: 'Each person could choose several: together they can be more than all of them',
    }),
  ),
  hidden: Type.Optional(
    Type.Integer({ description: 'How many options are not here, if they cannot be put together in one' }),
  ),
  few: Type.Optional(
    Type.Integer({
      description: 'How many groups are not here, because who asks cannot know what one or two people say',
    }),
  ),
  options: Type.Array(Type.Omit(Counted, ['count']), {
    description: 'What is counted in each group. Nothing if they are numbers',
  }),
  groups: Type.Array(
    Type.Object({
      id: Type.String(),
      label: Type.String(),
      isGone: Type.Optional(Type.Boolean()),
      isSilent: Type.Optional(
        Type.Boolean({ description: 'They have not answered the question that makes them' }),
      ),
      count: Type.Integer({ minimum: 0, description: 'How many people of the group have answered' }),
      counts: Type.Array(Count, { description: 'The ones of each option' }),
      average: Type.Optional(Type.Number()),
      score: Type.Optional(Type.Integer({ description: 'The one of a recommendation' })),
      total: Type.Optional(Type.Number({ description: 'The sum of the numbers' })),
    }),
  ),
})
export type Compared = Static<typeof Compared>

/** Some people that have something in common, and where each one of them comes from. */
export interface Group<From> {
  id: string
  label: string
  isGone?: true
  isSilent?: true
  has: Set<From>
}

/** Whether its answers are a few, so that they can make groups. Who has to accept something has only one answer. */
export const makesGroups = (question: Question): boolean =>
  question.type !== 'consent' && question.type !== 'nps' && typeOf(question).outcomes !== undefined

const compared = new Set<Question['type']>(['choice', 'choices', 'yes-no', 'rating', 'nps', 'number'])
/** Whether what each group answers to it can be compared. */
export const isCompared = (question: Question): boolean => compared.has(question.type)

/** With more, nobody compares anything. */
const mostGroups = 30

/** In the order of the form, and only the ones in which there is somebody. At the end, who has not answered it. */
export function groupsBy<From extends { answers: Answers }>(
  { question, before, given }: Gathered<From>,
  all: From[],
): Group<From>[] {
  const { all: outcomesIn, of: outcomesOf } = typeOf(question).outcomes!
  const found = new Map<string, Group<From>>(
    withGone(outcomesIn(question), before.map(outcomesIn)).map((each) => [
      each.id,
      { ...each, has: new Set() },
    ]),
  )
  const rest = new Set(all)
  for (const { answer, from } of given) {
    for (const id of outcomesOf(answer)) found.get(id)?.has.add(from)
    rest.delete(from)
  }
  const some = [...found.values()].filter(({ has }) => has.size > 0)
  const groups = some.length > mostGroups ? foldGroups(some) : some
  return rest.size > 0 ? [...groups, { id: '', label: '', isSilent: true, has: rest }] : groups
}

/** The ones with fewer people go together. */
function foldGroups<From>(groups: Group<From>[]): Group<From>[] {
  const biggest = new Set(groups.toSorted((a, b) => b.has.size - a.has.size).slice(0, mostGroups - 1))
  const others = groups.filter((group) => !biggest.has(group)).flatMap(({ has }) => [...has])
  return [
    ...groups.filter((group) => biggest.has(group)),
    // With a dot, it is never the one of an answer.
    { id: '.', label: '', has: new Set(others) },
  ]
}

/** How many options are told apart, as in a question with several rows. */
const mostOptions = 8

/** Nothing if what is answered cannot be compared, as a text, or if nobody has answered. */
export function compareGroups<From>(gathered: Gathered<From>, groups: Group<From>[]): Compared | undefined {
  const all = summaryOf(gathered)
  const options = all && isCompared(gathered.question) && optionsOf(all)
  if (!options) return undefined
  const isSeveral = all.kind === 'options' && all.isSeveral
  return compare(gathered.given, groups, options, isSeveral, (given) => {
    const summary = summaryOf({ ...gathered, given })!
    return { options: optionsOf(summary)!, ...figuresOf(summary, given) }
  })
}

/** The same with something that is not answered, as the state of a request: each one has one of the options. */
export const compareKinds = <From>(
  given: { from: From; option: string }[],
  groups: Group<From>[],
  options: Counted[],
): Compared =>
  compare(given, groups, options, false, (own) => {
    const counts = countOf(own.map(({ option }) => option))
    return { options: options.map((option) => ({ ...option, count: counts.get(option.id) ?? 0 })) }
  })

/** The same with a number, as a score. Its sum means nothing. */
export const compareNumbers = <From>(
  given: { from: From; value: number }[],
  groups: Group<From>[],
): Compared =>
  compare(given, groups, [], false, (own) => ({
    options: [],
    average: summarizeNumbers(own.map(({ value }) => value)).average,
  }))

/** `say` is what one or more of them say together. */
function compare<From, Given extends { from: From }>(
  given: Given[],
  groups: Group<From>[],
  options: Counted[],
  isSeveral: boolean,
  say: (
    own: Given[],
  ) => Pick<Compared['groups'][number], 'average' | 'score' | 'total'> & { options: Counted[] },
): Compared {
  const isLong = options.length > mostOptions
  // Who has chosen several would be several times in the rest of them, so those are only left out.
  const isFolded = isLong && !isSeveral
  const biggest = new Set(
    options
      .toSorted((a, b) => b.count - a.count)
      .slice(0, isFolded ? mostOptions - 1 : mostOptions)
      .map(({ id }) => id),
  )
  const seen = isLong ? options.filter(({ id }) => biggest.has(id)) : options
  return {
    ...(isSeveral && { isSeveral }),
    ...(isLong && isSeveral && { hidden: options.length - seen.length }),
    options: [
      ...seen.map(({ id, label, isGone }) => ({ id, label, ...(isGone && { isGone }) })),
      ...(isFolded ? [{ id: '', label: '' }] : []),
    ],
    groups: groups
      .map(({ has, ...group }) => ({ group, own: given.filter(({ from }) => has.has(from)) }))
      .filter(({ own }) => own.length > 0)
      .map(({ group, own }) => {
        const { options: said, ...figures } = say(own)
        const counts = new Map(said.map(({ id, count }) => [id, count]))
        const told = seen.map(({ id }) => counts.get(id) ?? 0)
        return {
          ...group,
          count: own.length,
          counts: isFolded ? [...told, own.length - sum(told)] : told,
          ...figures,
        }
      }),
  }
}

/** What there is to choose from. None if it is a number, and nothing if it cannot be compared. */
function optionsOf(summary: Summary): Counted[] | undefined {
  switch (summary.kind) {
    case 'options':
      return summary.options
    case 'levels':
      return joinLevels(summary.levels)
    case 'recommendation':
      return (['detractors', 'passives', 'promoters'] as const).map((id) => ({
        id,
        label: '',
        count: summary[id],
      }))
    case 'numbers':
      return []
    default:
      return undefined
  }
}

/** Two by two if there are too many, so that no part of a scale is left out. */
function joinLevels(levels: { level: number; count: number }[]): Counted[] {
  const size = levels.length > mostOptions ? 2 : 1
  return Array.from({ length: Math.ceil(levels.length / size) }, (_, index) => {
    const some = levels.slice(index * size, (index + 1) * size)
    const label = [...new Set([some[0]!.level, some.at(-1)!.level])].join('–')
    return { id: label, label, count: sum(some.map(({ count }) => count)) }
  })
}

function figuresOf(summary: Summary, given: Gathered<unknown>['given']) {
  if (summary.kind === 'levels') return { average: summary.average }
  if (summary.kind === 'recommendation') return { score: summary.score }
  if (summary.kind !== 'numbers') return {}
  return { average: summary.average, total: tidy(sum(given.map(({ answer }) => answer as number))) }
}
