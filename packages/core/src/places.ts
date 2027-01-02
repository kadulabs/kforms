import { isAlwaysIn, isBranched } from './branching.ts'
import { type Form, questionsOf } from './form.ts'
import type { Question } from './questions/index.ts'
import { requiredIfOf } from './questions/branches.ts'
import type { Option } from './questions/options.ts'
import { withQuestions } from './quiz.ts'

// The options that only some people can choose, such as the workshops of an open day. In the form that somebody writes, an option
// says how many places it has; in the one that is being answered, how many are left, and none is zero.

/** How many places each option has, or how many are left, by the identifier of its question. Only the ones that have a limit. */
export type Places = Record<string, Record<string, number>>

type Chooser = Extract<Question, { type: 'choice' | 'choices' }>
const isChooser = (question: Question): question is Chooser =>
  question.type === 'choice' || question.type === 'choices'

/** The ones of some questions. */
export const placesIn = (questions: Question[]): Places =>
  Object.fromEntries(
    questions.filter(isChooser).flatMap(({ id, options }) => {
      const limited = options.flatMap((option): [string, number][] =>
        option.places === undefined ? [] : [[option.id, option.places]],
      )
      return limited.length > 0 ? [[id, Object.fromEntries(limited)]] : []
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

/** The form, with what is left of each option. What `left` does not say has no limit any more. */
export const withPlacesLeft = (form: Form, left: Places): Form =>
  withPlaces(form, ({ id }, option) => left[id]?.[option.id])

/** For who fills it in from inside: the unit can go over them. */
export const withoutPlaces = (form: Form): Form => withPlaces(form, () => undefined)

/** Whether nobody can send it, with the places that are left: there is nothing to choose in a question that everybody has to answer. */
export function isFull(form: Form): boolean {
  // After the first page, with other answers it can be that nobody asks for it.
  const pages = isBranched(form) ? form.pages.slice(0, 1) : form.pages
  return pages.some((page) =>
    questionsOf([page]).some(
      (question) =>
        isChooser(question) &&
        question.required &&
        !requiredIfOf(question) &&
        !page.showIf &&
        isAlwaysIn(page, question) &&
        question.options.length > 0 &&
        question.options.every(({ places }) => places === 0),
    ),
  )
}
