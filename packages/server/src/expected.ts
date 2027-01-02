import type { Expected, ExpectedAnswers, ExpectedOption, PersonInCharge } from '@kaduforms/api'
import {
  type Answer,
  answerLines,
  type Chooser,
  expectedOptions,
  expectingIn,
  type Form,
  outcomesOf,
  type Question,
  questionsOf,
} from '@kaduforms/core'
import { type Database, inTransaction } from './database.ts'
import { readVersions } from './received.ts'

// A question can say of what each submission is, such as the group of a centre: one is awaited for each of its options. What is
// denied or withdrawn is as if it had not arrived.

/** How many submissions are said of each option, and of the ones that are not in the list. */
const mostLatest = 3
const mostOthers = 10

interface Arrived {
  question: string
  option: string | null
  /** The place of this one among the ones of its option, from the last one. */
  place: number
  total: number
  number: string
  submittedAt: Date
  person: string | null
  version: number
  answer: Answer
}

/** Of the form that is published now. Nothing is awaited if it has no question that says it. */
export async function readExpected(database: Database, formId: string): Promise<Pick<Expected, 'questions'>> {
  const versions = await readVersions(database, formId)
  const [form] = versions.values()
  const questions = form ? expectingIn(questionsOf(form.pages)) : []
  if (questions.length === 0) return { questions: [] }
  const [arrived, notNeeded, inCharge] = await Promise.all([
    readArrived(database, formId, questions),
    readNotNeeded(database, formId),
    readInCharge(database, formId),
  ])
  return {
    questions: questions.map((question) => ({
      id: question.id,
      label: question.label,
      isOnce: question.expected === 'once',
      ...optionsOf(question, form!, arrived.get(question.id) ?? [], { notNeeded, inCharge }),
      others: othersOf(question, arrived.get(question.id) ?? [], versions),
    })),
  }
}

/** The last ones of each option, and how many there are. */
async function readArrived(
  database: Database,
  formId: string,
  questions: Chooser[],
): Promise<Map<string, Arrived[]>> {
  const expected = questions.flatMap((question) =>
    expectedOptions(question).map((option) => ({ question: question.id, option: option.id })),
  )
  const { rows } = await database.query<Arrived>(
    `with expected as (
      select * from unnest($2::text[], $3::text[]) as expected (question, option)
    ), chosen as (
      -- What is not awaited goes together.
      select asked.question, expected.option, number, submitted_at, person_id, version, answers -> asked.question as answer,
        row_number() over (partition by asked.question, expected.option order by submitted_at desc, submissions.id desc) as place,
        count(*) over (partition by asked.question, expected.option) as total
      from submissions
        cross join (select distinct question from expected) as asked
        cross join lateral jsonb_path_query(answers -> asked.question, 'lax $[*].option') as given (option)
        left join expected on expected.question = asked.question and expected.option = given.option #>> '{}'
      where form_id = $1 and state is distinct from 'denied' and state is distinct from 'withdrawn'
    )
    select question, option, place::integer, total::integer, number, submitted_at as "submittedAt", users.name as person, version, answer
    from chosen left join users on users.id = person_id
    where place <= case when option is null then $5::integer else $4::integer end
    order by question, option, place`,
    [
      formId,
      expected.map(({ question }) => question),
      expected.map(({ option }) => option),
      mostLatest,
      mostOthers,
    ],
  )
  return Map.groupBy(rows, ({ question }) => question)
}

interface Mark {
  question: string
  option: string
  reason: string
  by: string | null
  at: Date
}

async function readNotNeeded(database: Database, formId: string): Promise<Map<string, Mark>> {
  const { rows } = await database.query<Mark>(
    `select question, option, reason, name as by, marked_at as at
    from not_needed left join users on users.id = marked_by where form_id = $1`,
    [formId],
  )
  return new Map(rows.map((row) => [`${row.question} ${row.option}`, row]))
}

interface InChargeRow extends Pick<PersonInCharge, 'email' | 'canBeReminded'> {
  question: string
  option: string
  remindedAt: Date | null
  isWaiting: boolean
  failure: PersonInCharge['failure'] | null
  hasOptedOut: boolean
}

async function readInCharge(database: Database, formId: string): Promise<Map<string, PersonInCharge[]>> {
  const { rows } = await database.query<InChargeRow>(
    `select in_charge.question, option, email, reminded_at as "remindedAt", failure, coalesce(has_opted_out, false) as "hasOptedOut",
      send_at is not null and not has_opted_out as "isWaiting",
      code is null or (send_at is null and not has_opted_out and (reminded_at is null or reminded_at <= now() - interval '1 day'))
        as "canBeReminded"
    from in_charge left join in_charge_emails as written using (form_id, email)
    where form_id = $1 order by email`,
    [formId],
  )
  const people = rows.map(({ question, option, remindedAt, isWaiting, failure, hasOptedOut, ...person }) => ({
    of: `${question} ${option}`,
    person: {
      ...person,
      ...(remindedAt && { remindedAt: remindedAt.toISOString() }),
      ...(isWaiting && { isWaiting }),
      ...(failure && { failure }),
      ...(hasOptedOut && { hasOptedOut }),
    },
  }))
  return new Map(
    [...Map.groupBy(people, (each) => each.of)].map(([of, some]) => [of, some.map(({ person }) => person)]),
  )
}

/** What has been said of each option. */
interface Said {
  notNeeded: Map<string, Mark>
  inCharge: Map<string, PersonInCharge[]>
}

/** By the answers of the other question, if they depend on another one. */
function optionsOf(
  question: Chooser,
  form: Form,
  arrived: Arrived[],
  { notNeeded, inCharge }: Said,
): Pick<ExpectedAnswers, 'groupedBy' | 'options'> {
  const source = question.optionsBy && questionsOf(form.pages).find(({ id }) => id === question.optionsBy)
  const groups = source ? outcomesOf(source) : []
  const byOption = Map.groupBy(arrived, ({ option }) => option)
  const options = expectedOptions(question).map(({ id, label, onlyWith }) => {
    const mark = notNeeded.get(`${question.id} ${id}`)
    const own = byOption.get(id) ?? []
    const within = groups.filter((each) => onlyWith?.includes(each.id))
    return {
      order: within.length > 0 ? groups.indexOf(within[0]!) : groups.length,
      option: {
        id,
        label,
        ...(within.length > 0 && { group: within.map((each) => each.label).join(', ') }),
        total: own[0]?.total ?? 0,
        latest: own.map(toArrived),
        inCharge: inCharge.get(`${question.id} ${id}`) ?? [],
        ...(mark && {
          notNeeded: { reason: mark.reason, ...(mark.by && { by: mark.by }), at: mark.at.toISOString() },
        }),
      } satisfies ExpectedOption,
    }
  })
  return {
    ...(source && options.some(({ option }) => option.group) && { groupedBy: source.label }),
    options: options.toSorted((one, other) => one.order - other.order).map(({ option }) => option),
  }
}

/** What they say, as it was read when they were sent. */
function othersOf(
  { id }: Question,
  arrived: Arrived[],
  versions: Map<number, Form>,
): ExpectedAnswers['others'] {
  const others = arrived.filter(({ option }) => option === null)
  return {
    total: others[0]?.total ?? 0,
    latest: others.map((each) => {
      // One of a version that has just been published would not be there.
      const question = questionsOf(versions.get(each.version)?.pages ?? []).find((one) => one.id === id)
      return { ...toArrived(each), text: question ? answerLines(question, each.answer).join(', ') : '' }
    }),
  }
}

const toArrived = ({ number, submittedAt, person }: Arrived) => ({
  number,
  submittedAt: submittedAt.toISOString(),
  ...(person && { person }),
})

/** What is said of some options, and who says it. */
export type Saying = Record<'formId' | 'question' | 'personId', string>

/** Whether something is awaited of all of them, in the form that is published now. */
async function areAwaited(
  database: Database,
  { formId, question: asked }: Saying,
  options: string[],
): Promise<boolean> {
  const [form] = (await readVersions(database, formId)).values()
  const question = form && expectingIn(questionsOf(form.pages)).find(({ id }) => id === asked)
  const known = new Set(question && expectedOptions(question).map(({ id }) => id))
  return options.every((option) => known.has(option))
}

/** Nothing has to arrive of some options, or it has to again if it is not said why. It returns false if they are not awaited. */
export async function markNotNeeded(
  database: Database,
  saying: Saying,
  options: string[],
  reason: string | undefined,
): Promise<boolean> {
  if (!(await areAwaited(database, saying, options))) return false
  const { formId, question: asked, personId } = saying
  if (reason === undefined)
    await database.query('delete from not_needed where form_id = $1 and question = $2 and option = any($3)', [
      formId,
      asked,
      options,
    ])
  else
    await database.query(
      `insert into not_needed (form_id, question, option, reason, marked_by)
      select distinct $1::uuid, $2, option, $4, $5::uuid from unnest($3::text[]) as option
      on conflict (form_id, question, option)
        do update set reason = excluded.reason, marked_by = excluded.marked_by, marked_at = now()`,
      [formId, asked, options, reason.trim(), personId],
    )
  return true
}

/** Who has to send what is awaited of some options, instead of who was there. It returns false if they are not awaited. */
export async function putInCharge(
  database: Database,
  saying: Saying,
  inCharge: { option: string; emails: string[] }[],
): Promise<boolean> {
  const options = inCharge.map(({ option }) => option)
  if (!(await areAwaited(database, saying, options))) return false
  const { formId, question, personId } = saying
  const pairs = inCharge.flatMap(({ option, emails }) =>
    emails.map((email) => ({ option, email: email.toLowerCase() })),
  )
  const people = [pairs.map(({ option }) => option), pairs.map(({ email }) => email)]
  await inTransaction(database, async (connection) => {
    // Who stays keeps since when it is there.
    await connection.query(
      `delete from in_charge where form_id = $1 and question = $2 and option = any($3)
        and (option, email) not in (select * from unnest($4::text[], $5::text[]))`,
      [formId, question, options, ...people],
    )
    await connection.query(
      `insert into in_charge (form_id, question, option, email, added_by)
      select $1::uuid, $2, option, email, $5::uuid from unnest($3::text[], $4::text[]) as person (option, email)
      on conflict do nothing`,
      [formId, question, ...people, personId],
    )
  })
  return true
}
