import type { sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import { nameOf, placeName } from './names.ts'

/** To choose a question of before, by their pages. */
export function SourceOptions({ sources }: { sources: ReturnType<typeof sourcesFor> }) {
  const { form } = useEditor().state
  return sources.map(({ page, questions }) => (
    <optgroup key={page.id} label={placeName(form, page)}>
      {questions.map((question) => (
        <option key={question.id} value={question.id}>
          {nameOf({ kind: 'question', part: question })}
        </option>
      ))}
    </optgroup>
  ))
}
