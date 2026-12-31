import type { Answers, Form } from '@kforms/core'

/** What has just been sent, to print it. */
export interface JustSent {
  number: string
  form: Form
  answers: Answers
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
