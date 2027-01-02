import type { Static } from 'typebox'
import { choice } from './choice.ts'
import { choices } from './choices.ts'
import { consent } from './consent.ts'
import { phone, web } from './contact.ts'
import { date } from './date.ts'
import { email } from './email.ts'
import { file } from './file.ts'
import { matrix } from './matrix.ts'
import { number } from './number.ts'
import { iban, identity, postcode } from './official.ts'
import { ranking } from './ranking.ts'
import { nps, rating } from './rating.ts'
import { schedule } from './schedule.ts'
import { table } from './table.ts'
import { text } from './text.ts'
import { time } from './time.ts'
import type { QuestionType } from './type.ts'
import { yesNo } from './yes-no.ts'

/** The only list of the types of question. Its names are the ones that a form writes in `type`. */
export const questionTypes = {
  text,
  number,
  date,
  time,
  email,
  phone,
  web,
  identity,
  postcode,
  iban,
  file,
  choice,
  choices,
  'yes-no': yesNo,
  consent,
  rating,
  nps,
  matrix,
  ranking,
  schedule,
  table,
}

type Types = typeof questionTypes
export type QuestionTypeName = keyof Types
export type Question = { [Name in keyof Types]: Static<Types[Name]['schema']> }[keyof Types]
export type Answer = {
  [Name in keyof Types]: Extract<ReturnType<Types[Name]['read']>, { answer: unknown }>['answer']
}[keyof Types]

/** TypeScript cannot know that the type that is found is the one of this question. */
export const typeOf = (question: Question) =>
  questionTypes[question.type] as unknown as QuestionType<Types[keyof Types]['schema'], Answer>
