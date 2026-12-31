import type { QuestionToCorrect } from '@kaduforms/api'
import { Link, useNavigate } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.byQuestion

export const addressOfQuestion = (slug: string, id: string) =>
  `/manage/${slug}/correct/${encodeURIComponent(id)}`

/** It has been chosen in the list, and not by going on with the next one. */
export const isPicked = { isPicked: true }

interface Props {
  questions: QuestionToCorrect[]
  current: string
}

/** The questions, with what is left of each one. In a phone, they are a list that opens. */
export function QuestionQueue({ questions, current }: Props) {
  const { slug } = useManagedForm()
  const navigate = useNavigate()
  const groups = [
    { title: text.byPerson, found: questions.filter(({ isByPerson }) => isByPerson) },
    { title: text.byItself, found: questions.filter(({ isByPerson }) => !isByPerson) },
  ].filter(({ found }) => found.length > 0)
  return (
    <>
      <nav className="block queue" aria-label={text.questions}>
        {groups.map(({ title, found }) => (
          <section key={title}>
            <h3 className="queue__title">{title}</h3>
            <ul>
              {found.map((question) => (
                <li key={question.id}>
                  <Link
                    className="queue__item"
                    to={addressOfQuestion(slug, question.id)}
                    state={isPicked}
                    aria-current={question.id === current ? 'page' : undefined}
                  >
                    <span className="queue__name">{question.label}</span>{' '}
                    {question.pending > 0 ? (
                      <span className="queue__todo">
                        <Icon name="pending" />
                        {stateOf(question)}
                      </span>
                    ) : (
                      <span className="queue__state">{stateOf(question)}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <div className="queue__pick">
        <label className="question__label" htmlFor="pick">
          {text.question}
        </label>
        <select
          className="input"
          id="pick"
          value={current}
          onChange={({ target }) => void navigate(addressOfQuestion(slug, target.value), { state: isPicked })}
        >
          {groups.map(({ title, found }) => (
            <optgroup key={title} label={title}>
              {found.map((question) => (
                <option key={question.id} value={question.id}>
                  {question.pending > 0 ? text.option(question.label, question.pending) : question.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
    </>
  )
}

/** What there is still to do or, if there is nothing, what most deserves to be looked at. */
function stateOf({ isByPerson, pending, wrong, partly, right }: QuestionToCorrect): string {
  if (pending > 0) return text.missing(pending)
  if (wrong + partly + right === 0) return text.nobody
  if (isByPerson) return text.isDone
  if (wrong > 0) return text.wrong(wrong)
  return partly > 0 ? text.partly(partly) : text.allRight
}
