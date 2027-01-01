import { type FilledSheet, mostTold, type SheetToFillIn, type TeamSheet } from '@kaduforms/api'
import {
  type Answers,
  answerLines,
  type Changed,
  dayIn,
  everyFilled,
  type Form,
  problemText,
  type Question,
  readSheetRow,
  teamColumnsOf,
  teamQuestionsOf,
} from '@kaduforms/core'
import { createHash } from 'node:crypto'
import type { Database } from './database.ts'
import { teamHeadingsIn } from './downloads/sheet.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import { columnsIn, readVersions } from './received.ts'
import { filledWith } from './team.ts'

// Many submissions at once, with what somebody has written in a spreadsheet. First it is only told what would change; then, if
// nothing else has changed, it is kept.

/** What can be filled in, with the titles of the file that is downloaded. */
export async function readTeamSheet(database: Database, formId: string) {
  const versions = await readVersions(database, formId)
  const [form] = versions.values()
  const headings = teamHeadingsIn(columnsIn([...versions.values()]))
  return {
    versions,
    form,
    columns: form
      ? teamColumnsOf(form).map((column) => ({ ...column, heading: headings.get(column.id) ?? column.label }))
      : [],
  }
}

export const toTeamSheet = ({ columns }: Awaited<ReturnType<typeof readTeamSheet>>): TeamSheet => ({
  columns: columns.map(({ id, heading, isTold }) => ({ id, heading, isTold })),
})

interface Change {
  id: string
  number: string
  revision: number
  next: Answers
  changed: Changed
}

/** Nothing, if the form does not have those columns now. */
export async function fillInSheet(
  database: Database,
  { formId, personId, parts }: { formId: string; personId: string; parts: Parts },
  { columns, rows, seen }: SheetToFillIn,
  timeZone: string,
): Promise<FilledSheet | undefined> {
  const { versions, form, columns: offered } = await readTeamSheet(database, formId)
  if (!form || columns.some((column) => !offered.some(({ id }) => id === column))) return undefined
  const numbers = rows.map(({ number }) => number.trim().toUpperCase())
  const submissions = await readSubmissions(database, { formId, parts, numbers })
  const today = dayIn(timeZone, new Date())
  const questions = new Map(teamQuestionsOf(form).map((question) => [question.id, question]))
  const told = new Set<string>()
  const unknown: string[] = []
  const changes: Change[] = []
  const problems: FilledSheet['problems'] = []
  let same = 0
  for (const [index, { cells }] of rows.entries()) {
    const number = numbers[index]!
    const submission = submissions.get(number)
    if (!submission) {
      unknown.push(number)
      continue
    }
    if (told.has(number)) {
      problems.push({ row: index, number, problem: 'Está en dos filas. Deja sólo una.' })
      continue
    }
    told.add(number)
    const { id, revision, version, answers, before } = submission
    const formThen = versions.get(version)!
    const written = Object.fromEntries(
      columns.flatMap((column, place) => {
        const cell = cells[place] ?? undefined
        return cell === undefined ? [] : [[column, cell]]
      }),
    )
    const row = readSheetRow(form, { form: formThen, answers }, before ?? {}, written)
    const filled = row && filledWith({ form, formThen, answers, before }, row.values, today)
    if (!filled || Object.keys(filled.changed).length === 0) same += 1
    else changes.push({ id, number, revision, next: filled.next, changed: filled.changed })
    for (const question of row?.notAsked ?? [])
      problems.push({ row: index, number, label: labelOf(questions, question), problem: notAsked })
    for (const { question = '', ...problem } of filled?.problems ?? [])
      problems.push({
        row: index,
        number,
        label: labelOf(questions, question),
        problem: problemText(problem, questions.get(question)),
      })
  }
  const digest = digestOf(changes)
  const canBeSaved = seen === digest && problems.length === 0 && changes.length > 0
  return {
    isSaved: canBeSaved && (await keep(database, changes, personId)),
    seen: digest,
    total: changes.length,
    changes: changes
      .slice(0, mostTold)
      .map(({ number, changed }) => ({ number, changed: readChanged(form, questions, changed) })),
    same,
    unknown,
    wrong: problems.length,
    problems: problems.slice(0, mostTold),
  }
}

const notAsked = 'Con lo que respondió, aquí no se pregunta. Déjala en blanco.'

const labelOf = (questions: Map<string, Question>, id: string) => questions.get(id)?.label ?? ''

/** What would be kept, to know later whether it is still the same. */
const digestOf = (changes: Change[]) =>
  createHash('sha256')
    .update(JSON.stringify(changes.map(({ id, revision, next }) => [id, revision, next])))
    .digest('base64url')

interface Submission {
  id: string
  number: string
  version: number
  answers: Answers
  /** What the unit had filled in. */
  before: Answers | null
  revision: number
}

/** The ones that there are, and that person sees. */
async function readSubmissions(
  database: Database,
  { formId, parts, numbers }: { formId: string; parts: Parts; numbers: string[] },
): Promise<Map<string, Submission>> {
  const { rows } = await database.query<Submission>(
    `select id, number, version, answers, team_answers as before, team_revision as revision from submissions
    where form_id = $1 and number = any($2) and ${isSeenWith('$3')}`,
    [formId, numbers, toParameter(parts)],
  )
  return new Map(rows.map((row) => [row.number, row]))
}

/** In the order of the form. */
function readChanged(form: Form, questions: Map<string, Question>, changed: Changed) {
  const linesOf = (id: string, answer: Answers[string] | undefined) => {
    const [filled] = answer === undefined ? [] : everyFilled([form], { [id]: answer })
    return filled && answerLines(filled.question, filled.answer)
  }
  return [...questions.values()]
    .filter(({ id }) => id in changed)
    .map(({ id, label }) => {
      const [before, after] = [linesOf(id, changed[id]!.before), linesOf(id, changed[id]!.after)]
      return { label, ...(before && { before }), ...(after && { after }) }
    })
}

/** All of them, or none if somebody has changed one meanwhile. */
async function keep(database: Database, changes: Change[], personId: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `with given as (
      select * from jsonb_to_recordset($1::jsonb) as each (id uuid, revision integer, next jsonb, changed jsonb)
    ), there as (
      select submissions.id from submissions join given using (id) where team_revision = revision
      order by submissions.id for update of submissions
    ), filled as (
      update submissions set team_answers = next, team_revision = team_revision + 1
      from given where submissions.id = given.id and (select count(*) from there) = $3
      returning submissions.id, changed
    )
    insert into team_changes (submission_id, changed_by, changed) select id, $2, changed from filled`,
    [
      JSON.stringify(changes.map(({ id, revision, next, changed }) => ({ id, revision, next, changed }))),
      personId,
      changes.length,
    ],
  )
  return rowCount === changes.length
}
