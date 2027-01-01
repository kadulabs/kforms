import { messages } from '../messages.ts'
import type { sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import { nameOf, nameOfPage } from './names.ts'

/** To choose a question of before, by their pages. */
export function SourceOptions({ sources }: { sources: ReturnType<typeof sourcesFor> }) {
  const { pages } = useEditor().state.form
  return sources.map(({ page, questions }) => (
    <optgroup
      key={page.id}
      label={messages.edit.properties.pageNumber(pages.indexOf(page) + 1, nameOfPage(page))}
    >
      {questions.map((question) => (
        <option key={question.id} value={question.id}>
          {nameOf({ kind: 'question', part: question })}
        </option>
      ))}
    </optgroup>
  ))
}
