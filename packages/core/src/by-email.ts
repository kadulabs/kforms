import type { Answers } from './answers.ts'
import { type Form, questionsOf } from './form.ts'
import { isCalculated } from './questions/calculation.ts'
import type { Question } from './questions/index.ts'
import { lengthOf } from './questions/clean.ts'
import { longestText } from './questions/text.ts'

/** What there is in an email, and can be the answer of a question. */
export const emailParts = ['text', 'subject', 'name', 'address', 'files'] as const
export type EmailPart = (typeof emailParts)[number]
/** To which question each one goes. What goes to none is only read in the email. */
export type EmailAnswers = Partial<Record<EmailPart, string>>

const typeOf: Record<EmailPart, Question['type']> = {
  text: 'text',
  subject: 'text',
  name: 'text',
  address: 'email',
  files: 'file',
}

const isLong = (question: Question) => 'multiline' in question && Boolean(question.multiline)

/** The ones to which something of an email can go. What somebody writes in it does not fit in a line. */
export const questionsForEmail = ({ pages }: Pick<Form, 'pages'>, part: EmailPart): Question[] =>
  questionsOf(pages).filter(
    (question) =>
      question.type === typeOf[part] && !isCalculated(question) && (part !== 'text' || isLong(question)),
  )

/** Without the ones that are not in the form, or are of another type. To each question only goes one thing. */
export function knownEmailAnswers(form: Pick<Form, 'pages'>, chosen: EmailAnswers): EmailAnswers {
  const known: EmailAnswers = {}
  for (const part of emailParts) {
    const id = chosen[part]
    if (!id || Object.values(known).includes(id)) continue
    if (questionsForEmail(form, part).some((question) => question.id === id)) known[part] = id
  }
  return known
}

/** While nobody chooses anything: the first long text, the first address and the first files. */
export const usualEmailAnswers = (form: Pick<Form, 'pages'>): EmailAnswers =>
  Object.fromEntries(
    (['text', 'address', 'files'] as const).flatMap((part) => {
      const [first] = questionsForEmail(form, part)
      return first ? [[part, first.id]] : []
    }),
  )

/** What an email answers. A text that does not fit is cut: all of it is in the email. */
export function answersOfEmail(
  form: Pick<Form, 'pages'>,
  chosen: EmailAnswers,
  /** What there is of each part, as its question keeps it. */
  said: Partial<Record<EmailPart, unknown>>,
): Answers {
  const known = knownEmailAnswers(form, chosen)
  const questions = new Map(questionsOf(form.pages).map((question) => [question.id, question]))
  const answers: Answers = {}
  for (const part of emailParts) {
    const question = questions.get(known[part] ?? '')
    const answer = said[part]
    if (!question || answer === undefined) continue
    answers[question.id] =
      question.type === 'text' ? cut(String(answer), question.maxLength ?? longestText) : (answer as never)
  }
  return answers
}

/** What says that there is more, if there is place for it. */
const mark = ' […]'
function cut(text: string, most: number): string {
  if (lengthOf(text) <= most) return text
  const end = most > mark.length ? mark : ''
  return `${[...text]
    .slice(0, most - end.length)
    .join('')
    .trimEnd()}${end}`
}
