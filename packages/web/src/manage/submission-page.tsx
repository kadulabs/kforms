import type { ManagedSubmission } from '@kforms/api'
import type { Answers } from '@kforms/core'
import { useEffect } from 'react'
import { Link, useLoaderData, useSearchParams } from 'react-router'
import { messages } from '../messages.ts'
import { AnswerList } from '../pages/answer-list.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { longDate } from '../when.ts'
import { useManagedForm } from './form-layout.tsx'
import { rememberSeen } from './last-seen.ts'
import { MoveButton } from './move-button.tsx'
import { readView, writeView } from './view.ts'

const text = messages.submission

/** One submission, with the questions of the version that was answered. */
export function SubmissionPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { number, submittedAt, person, form, answers, place } = useLoaderData<ManagedSubmission>()
  const view = readView(useSearchParams()[0])
  useEffect(() => rememberSeen(number), [number])
  const addressOf = (other: string | undefined) =>
    other && `/manage/${slug}/submissions/${other}${writeView({ ...view, page: 1 })}`
  return (
    <main className="page page--form">
      <title>{`${text.title(number)} · ${title} · ${institution}`}</title>
      <Link className="back" to={`/manage/${slug}${writeView({ ...view, page: place?.page ?? 1 })}`}>
        <Icon name="back" />
        {view.search ? text.backToSearch(view.search) : text.back}
      </Link>
      <div className="submission-head">
        <h2 aria-live="polite">{number}</h2>
        <p>
          <time dateTime={submittedAt}>{longDate(new Date(submittedAt))}</time>
        </p>
        <button type="button" className="button" onClick={() => print()}>
          <Icon name="print" />
          {text.print}
        </button>
        {place && place.found > 1 && (
          <nav className="submission-head__move" aria-label={text.others}>
            <p>{text.place(place.position, place.found)}</p>
            <MoveButton to={addressOf(place.previous)} direction="previous" />
            <MoveButton to={addressOf(place.next)} direction="next" />
          </nav>
        )}
      </div>
      {person && (
        <p className="submission-who">
          {text.by} <strong>{person.name}</strong>
          {person.email && ` · ${person.email}`}
        </p>
      )}
      {form.pages.map((page) => (
        <section key={page.id} className="block" aria-labelledby={`page-${page.id}`}>
          <h3 className="block__title" id={`page-${page.id}`}>
            {page.title.trim() || messages.fill.questions}
          </h3>
          <AnswerList page={page} answers={answers as Answers} />
        </section>
      ))}
    </main>
  )
}
