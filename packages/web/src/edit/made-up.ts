import {
  acceptOf,
  type Answer,
  type Answers,
  checkAnswer,
  type Form,
  isCalculated,
  onDay,
  type Page,
  patternTexts,
  placeOfLimit,
  type Question,
  questionsOf,
  type QuestionTypeName,
  scaleOf,
  seenWith,
  type Sent,
  type TableColumn,
  teamWith,
} from '@kaduforms/core'
import { messages } from '../messages.ts'

// Answers that nobody has given, to see how something reads before anybody has answered. They are always the same ones.

const text = messages.edit.madeUp

/** `turn` is how many there are before of the same type: if not, a trip would begin and finish on the same day. */
interface Place {
  day: string
  turn: number
}
type Ask<Name> = Extract<Question, { type: Name }>

/** In the ones with limits, what would be written without them is moved to the nearest one. */
function between<Value extends number | string>(
  value: Value,
  { min, max }: { min?: unknown; max?: unknown },
): Value {
  if (typeof min === typeof value && value < (min as Value)) return min as Value
  return typeof max === typeof value && value > (max as Value) ? (max as Value) : value
}

function sentence({ multiline, pattern, minLength = 1, maxLength = Infinity }: Ask<'text'>): string {
  const usual = pattern?.rule === 'digits' ? '12345678' : multiline ? text.long : text.short
  const [part = ''] = pattern ? patternTexts(pattern) : []
  const [before, after] = [
    pattern?.rule === 'starts' || pattern?.rule === 'has' ? part : '',
    pattern?.rule === 'ends' ? part : '',
  ]
  const room = (length: number) => Math.max(0, length - before.length - after.length)
  const space = pattern?.rule === 'digits' || !multiline ? '' : ' '
  let middle = usual
  while (middle.length < room(minLength)) middle += space + usual
  return before + middle.slice(0, room(maxLength)).trim() + after
}

const address = (end: string | undefined): string =>
  !end
    ? text.email
    : end.startsWith('@')
      ? `${text.user}${end}`
      : `${text.user}@${end.replace(/^\./, 'www.')}`

const usual: { [Name in QuestionTypeName]: (question: Ask<Name>, place: Place) => unknown } = {
  text: sentence,
  number: ({ decimals, min, max }, { turn }) => between((decimals ? 1234.5 : 12) * (turn + 1), { min, max }),
  date: ({ min, max }, { day, turn }) =>
    between(placeOfLimit({ today: true, plus: 7 * turn }, day) as string, { min, max }),
  time: ({ min, max }, { turn }) => between(`${10 + ((2 * turn) % 12)}:00`, { min, max }),
  choice: ({ options: [first] }) => first && { option: first.id },
  choices: ({ options, minChoices = 1, maxChoices = Infinity }) =>
    options
      .filter(({ above }) => !above)
      .slice(0, Math.max(minChoices, Math.min(2, maxChoices)))
      .map(({ id }) => ({ option: id })),
  'yes-no': () => true,
  consent: () => true,
  matrix: ({ rows, options }) =>
    Object.fromEntries(rows.map(({ id }, index) => [id, options[index % options.length]?.id])),
  ranking: ({ options }) => options.map(({ id }) => id),
  rating: (question) => Math.ceil(0.75 * scaleOf(question)!.last),
  nps: () => 9,
  email: ({ pattern }) => address(pattern && patternTexts(pattern)[0]),
  phone: () => '600000000',
  web: () => 'https://www.example.org',
  // The ones with which everybody explains what one is like. They are right, and of nobody.
  identity: () => '12345678Z',
  postcode: () => '28001',
  iban: () => 'ES9121000418450200051332',
  file: (question) => [
    {
      id: '00000000-0000-4000-8000-000000000000',
      name: `${text.file}${acceptOf(question)?.split(',')[0] ?? '.pdf'}`,
      size: 250_000,
    },
  ],
  schedule: ({ min, max, days = [1, 2, 3, 4, 5], earliest, latest }, { day }) => {
    const from = between(day, { min, max })
    const start = between('10:00', { min: earliest })
    return {
      from,
      // Some weeks, to see several dates.
      to: between(placeOfLimit({ today: true, plus: 28 }, from) as string, { max }),
      slots: days.slice(0, 2).map((each) => ({
        day: each,
        start,
        end: between(placeOfLimit({ today: true, plus: 120 }, start) as string, { max: latest }),
      })),
    }
  },
  table: ({ columns, minRows = 1, maxRows = Infinity }, { day }) =>
    Array.from({ length: Math.max(minRows, Math.min(2, maxRows)) }, (_, turn) =>
      Object.fromEntries(
        columns.flatMap((column) =>
          isCalculated(column) ? [] : [[column.id, answerTo(column, { day, turn })]],
        ),
      ),
    ),
}

/** A column has the same properties as a question of its type. */
const answerTo = (question: Question | TableColumn, place: Place): unknown =>
  (usual[question.type] as (one: typeof question, place: Place) => unknown)(question, place)

/** Only to one of them, as if it was the first one. */
export const exampleFor = (question: Question, day: string): Answer => {
  const given = answerTo(question, { day, turn: 0 })
  return checkAnswer(question, given).answer ?? (given as Answer)
}

/** To all of them that somebody who answers this sees, from the first one to the last one. */
function answersTo(all: Question[], seenIn: (values: Answers) => Page[], day: string): Answers {
  const answers: Answers = {}
  const turns = new Map<string, number>()
  for (const { id, type } of all) {
    const question = questionsOf(seenIn(answers)).find((each) => each.id === id)
    if (!question) continue
    const turn = turns.get(type) ?? 0
    turns.set(type, turn + 1)
    const { answer } = checkAnswer(
      question,
      isCalculated(question) ? undefined : answerTo(question, { day, turn }),
    )
    if (answer !== undefined) answers[id] = answer
  }
  // What is calculated in each row is only known with the row.
  for (const question of questionsOf(seenIn(answers))) {
    const { answer } = checkAnswer(question, answers[question.id])
    if (answer !== undefined) answers[question.id] = answer
  }
  return answers
}

/** What somebody could have sent on a day. */
export function madeUp(form: Form, day: string): Answers {
  const then = onDay(form, day)
  return answersTo(questionsOf(form.pages), (answers) => seenWith(then, answers).pages, day)
}

/** What the unit could have filled in of it. */
export function madeUpByTeam(form: Form, sent: Sent, day: string): Answers {
  const then = onDay(form, day)
  const pagesWith = (answers: Answers) => [teamWith(then, sent, answers) ?? []].flat()
  return answersTo(questionsOf(form.team ? [form.team] : []), pagesWith, day)
}
