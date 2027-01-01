import type { Asked } from '@kaduforms/api'
import type { Question } from '@kaduforms/core'
import { useLang, useWords } from '../words/reading-in.tsx'

/** What who has sent a request has been asked to correct, in the order of its form. */
export function AskedList({ asked, questions }: { asked: Asked; questions: Question[] }) {
  const { request: text } = useWords().own
  const langOf = useLang()
  const found = questions.filter(({ id }) => asked[id])
  if (found.length === 0) return null
  return (
    <dl className="wanted" aria-label={text.toCorrect}>
      {found.map(({ id, label }) => (
        <div key={id}>
          <dt lang={langOf(label)}>{label}</dt>
          <dd>{asked[id]}</dd>
        </div>
      ))}
    </dl>
  )
}
