import { isAlwaysIn, isBranched } from './branching.ts'
import { type Form, questionsOf } from './form.ts'
import type { Question } from './questions/index.ts'
import { requiredIfOf } from './questions/branches.ts'
import { expectedOptions, type Option } from './questions/options.ts'
import { withQuestions } from './quiz.ts'

// The options that only some people can choose, such as the workshops of an open day. In the form that somebody writes, an option
// says how many places it has; in the one that is being answered, how many are left, and none is zero.

/** How many places each option has, or how many are left, by the identifier of its question. Only the ones that have a limit. */
export type Places = Record<string, Record<string, number>>

export type Chooser = Extract<Question, { type: 'choice' | 'choices' }>
const isChooser = (question: Question): question is Chooser =>
  question.type === 'choice' || question.type === 'choices'

/** The ones that say of what each submission is, if one is awaited for each of their options. */
export const expectingIn = (questions: Question[]): Chooser[] =>
  questions.filter(isChooser).filter((each) => each.expected && expectedOptions(each).length > 0)

/** How many there are of each one. If only one submission is awaited for each of them, there is only one. */
const limitsOf = (question: Chooser): [string, number][] =>
  question.expected === 'once'
    ? expectedOptions(question).map(({ id }) => [id, 1])
    : question.options.flatMap(({ id, places }): [string, number][] =>
        places === undefined ? [] : [[id, places]],
      )

/** The ones of some questions. */
export const placesIn = (questions: Question[]): Places =>
  Object.fromEntries(
    questions.filter(isChooser).flatMap((question) => {
      const limited = limitsOf(question)
      return limited.length > 0 ? [[question.id, Object.fromEntries(limited)]] : []
    }),
  )

const withPlaces = (form: Form, placesOf: (question: Chooser, option: Option) => number | undefined): Form =>
  withQuestions(form, (question) => {
    if (!isChooser(question)) return question
    const options = question.options.map((option) => {
      const { places: _places, ...rest } = option
      const places = placesOf(question, option)
      return places === undefined ? rest : { ...rest, places }
    })
    return { ...question, options }
  })

/**
 * The form, with what is left of each option. What `left` does not say has no limit any more. Where only one submission is awaited
 * for each one, there is nothing to say until somebody sends it.
 */
export const withPlacesLeft = (form: Form, left: Places): Form =>
  withPlaces(form, ({ id, expected }, option) => {
    const places = left[id]?.[option.id]
    return expected === 'once' && places !== 0 ? undefined : places
  })

/** For who fills it in from inside: the unit can go over them. */
export const withoutPlaces = (form: Form): Form => withPlaces(form, () => undefined)

/**
 * Why nobody can send it, with the places that are left: there is nothing to choose in a question that everybody has to answer. It
 * is full, or all the submissions that were awaited are here. Nothing if it can be sent.
 */
export function whyFull(form: Form): 'full' | 'complete' | undefined {
  // After the first page, with other answers it can be that nobody asks for it.
  const pages = isBranched(form) ? form.pages.slice(0, 1) : form.pages
  const taken = pages.flatMap((page) =>
    questionsOf([page]).filter(
      (question): question is Chooser =>
        isChooser(question) &&
        question.required === true &&
        !requiredIfOf(question) &&
        !page.showIf &&
        isAlwaysIn(page, question) &&
        question.options.length > 0 &&
        question.options.every(({ places }) => places === 0),
    ),
  )
  if (taken.length === 0) return undefined
  return taken.every(({ expected }) => expected === 'once') ? 'complete' : 'full'
}
