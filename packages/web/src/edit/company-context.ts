import type { OtherEditor } from '@kaduforms/api'
import { createContext, use } from 'react'
import { EditorContext } from './context.ts'
import type { Undecided } from './saver.ts'
import { fieldOf } from './text-places.ts'

interface Company {
  people: OtherEditor[]
  undecided: Undecided[]
  /** `theirs`: the text of the other person. */
  decide: (one: Undecided, whose: 'mine' | 'theirs') => void
}

/** Who else is in the editor, and what has to be decided because of that. */
export const CompanyContext = createContext<Company>({
  people: [],
  undecided: [],
  decide: () => undefined,
})
export const useCompanyOfEditor = () => use(CompanyContext)

/** Who is writing in a field of what is selected here, and what has to be decided of it. Outside the editor, nobody and nothing. */
export function useField(field: string) {
  const { people, undecided } = useCompanyOfEditor()
  const selected = use(EditorContext)?.state.selected
  return {
    writer: people.find((person) => person.place === selected && person.writing === field),
    undecided: undecided.find(({ place }) => {
      const at = fieldOf(place)
      return at.part === selected && at.field === field
    }),
  }
}
