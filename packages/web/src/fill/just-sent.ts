import type { NextForm } from '@kaduforms/api'
import type { Answers, Form, Score } from '@kaduforms/core'

/** What has just been sent, to print it and, if it is a questionnaire, to see its score. */
export interface JustSent {
  number: string
  form: Form
  answers: Answers
  score?: Score | undefined
  /** Of the link where it can see what is said of it, if it is a request and its name is not kept. */
  code?: string | undefined
  /** The forms that can be answered now, with what they bring from this one. */
  next?: NextForm[] | undefined
}

// Only in the memory of the page, and until it is left: in a computer of several people, the next one cannot read it.
let last: JustSent | undefined

export const keepJustSent = (sent: JustSent) => {
  last = sent
}
export const findJustSent = (number: string | undefined) => (last?.number === number ? last : undefined)
export const forgetJustSent = () => {
  last = undefined
}
