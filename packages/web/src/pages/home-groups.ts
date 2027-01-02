import type { FormList, FormSummary } from '@kaduforms/api'
import { simplified, translated } from '@kaduforms/core'
import { languageOf } from '../words/choice.ts'

/** With more than these ones, they can be searched. */
export const fewForms = 10
/** The ones of a section that are seen without opening it. */
const firstOnes = 5

/** As it is going to be read, in that order. `ofPage` is the language of the page. */
export const inOrder = (forms: FormSummary[], ofPage: string): FormSummary[] =>
  forms
    .map((form) => translated<FormSummary>(form, languageOf(form)))
    .toSorted((one, other) => one.title.localeCompare(other.title, ofPage, { numeric: true }))

export interface Group {
  /** Nothing for the ones that are in none. */
  section?: FormList['sections'][number]
  /** The ones that are seen. */
  forms: FormSummary[]
  total: number
}

/** The forms by section, and the ones without it at the end. With words to find, only the ones that have all of them. */
export function groupForms({ forms, sections }: FormList, search: string, ofPage: string): Group[] {
  const words = simplified(search).split(/\s+/).filter(Boolean)
  const groupOf = (section?: Group['section']): Group => {
    const own = inOrder(
      forms.filter((form) => form.section === section?.slug),
      ofPage,
    )
    const found = own.filter(({ title, summary = '' }) => {
      const said = simplified(`${title} ${summary} ${section?.name ?? ''}`)
      return words.every((word) => said.includes(word))
    })
    // To say that there is one more takes as much as the one that is not seen.
    const isShort = section && words.length === 0 && found.length > firstOnes + 1
    return {
      ...(section && { section }),
      forms: isShort ? found.slice(0, firstOnes) : found,
      total: found.length,
    }
  }
  return [...sections.map(groupOf), groupOf()].filter(({ total }) => total > 0)
}
