import type { AnsweredForm } from '@kforms/api'
import type { Answers } from '@kforms/core'
import { Link, useLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { longDate } from '../when.ts'

const text = messages.own

/** One of them, as it was answered. */
export function OwnSubmissionPage() {
  const institution = useInstitution()
  const { number, submittedAt, form, answers } = useLoaderData<AnsweredForm>()
  return (
    <main className="page page--form" lang={form.language}>
      <title>{`${form.title} · ${number} · ${institution}`}</title>
      <Link className="back" to="/sent">
        <Icon name="back" />
        {text.title}
      </Link>
      <div className="submission-head submission-head--own">
        <h1>{form.title}</h1>
        <div className="submission-head__actions">
          <button type="button" className="button" onClick={() => print()}>
            <Icon name="print" />
            {messages.submission.print}
          </button>
        </div>
        <p>
          <strong className="submission-head__number">{number}</strong>
          <time dateTime={submittedAt}>{longDate(new Date(submittedAt))}</time>
        </p>
      </div>
      <AnswerPages form={form} answers={answers as Answers} level={2} />
    </main>
  )
}
