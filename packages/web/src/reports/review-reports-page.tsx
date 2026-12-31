import type { FormToReview, Report } from '@kforms/api'
import { type Form, questionsOf } from '@kforms/core'
import { type ReactNode, useState } from 'react'
import { Link, useLoaderData, useNavigate, useRevalidator } from 'react-router'
import { decide, statusOf } from '../api.ts'
import { reportedTrialAddress } from '../fill/filling.ts'
import { FormState } from '../manage/form-state.tsx'
import { type Notice, NoticeLine, sayNext } from '../manage/notice-line.tsx'
import { mailTo } from '../manage/owner.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { atTime, shortDate } from '../when.ts'
import { reportsAddress } from './reports-page.tsx'

const text = messages.reports

/** What has been told of a form, what it asks and whose it is, to decide what to do. */
export function ReviewReportsPage() {
  const institution = useInstitution()
  const form = useLoaderData<FormToReview>()
  const { title, state, status } = form
  const [notice, setNotice] = useState<Notice>()
  return (
    <main className="page page--list">
      <title>{`${title} · ${text.title} · ${institution}`}</title>
      <Link className="back" to={reportsAddress(status)}>
        <Icon name="back" />
        {text.title}
      </Link>
      <div className="sharing__intro decide__title">
        <h1 className="toolbar__title">{title}</h1>
        <FormState state={state} />
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      <div className="team">
        <div className="decide__what">
          <Told told={form.told} />
          <Asked slug={form.slug} form={form.form} />
        </div>
        <div className="settings__side sharing">
          <Decide form={form} say={setNotice} />
          <Facts form={form} />
        </div>
      </div>
    </main>
  )
}

/** The ones that are seen without asking for the rest. */
const lastOnes = 5

function Told({ told }: { told: Report[] }) {
  const [isAll, setIsAll] = useState(told.length <= lastOnes)
  const seen = isAll ? told : told.slice(0, lastOnes)
  return (
    <section className="block block--short" aria-labelledby="told">
      <h2 className="block__title" id="told">
        {text.columns.reason} <span className="toolbar__count">{told.length.toLocaleString('es-ES')}</span>
      </h2>
      <ul>
        {seen.map((report) => (
          <Said key={`${report.toldAt}-${report.email}-${report.details}`} report={report} />
        ))}
      </ul>
      {!isAll && (
        <p className="asked__see">
          <button type="button" className="link-button" onClick={() => setIsAll(true)}>
            {text.seeAll(told.length)}
          </button>
        </p>
      )}
    </section>
  )
}

const Said = ({ report: { reasons, details, email, toldAt } }: { report: Report }) => (
  <li className="report">
    <div className="report__top">
      <p className="report__why">{reasons.map((reason) => messages.report.reasons[reason]).join('. ')}</p>
      <time dateTime={toldAt}>{shortDate(new Date(toldAt))}</time>
    </div>
    {details && <p className="report__details">{details}</p>}
    <p className="report__who">{email ? <a href={`mailto:${email}`}>{email}</a> : text.noEmail}</p>
  </li>
)

const Asked = ({ slug, form }: { slug: string; form: Form }) => (
  <section className="block block--short" aria-labelledby="asked">
    <h2 className="block__title" id="asked">
      {text.asks}
    </h2>
    <ol className="asked">
      {questionsOf(form.pages).map(({ id, label, required }) => (
        <li key={id}>
          {label} {required && <span>{messages.fill.required}</span>}
        </li>
      ))}
    </ol>
    <div className="asked__see">
      <a href={reportedTrialAddress(slug)} target="_blank" rel="noreferrer">
        {messages.handover.see}
        <span className="visually-hidden"> {messages.managedForm.newTab}</span>
        <Icon name="open" />
      </a>
      <p className="prop__help">{messages.preview.note}</p>
    </div>
  </section>
)

interface DecideProps {
  form: FormToReview
  say: (notice: Notice | undefined) => void
}

function Decide({ form: { slug, title, state, status, reports }, say }: DecideProps) {
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const [isDeciding, setIsDeciding] = useState(false)
  const failed: Notice = { text: messages.members.failed, isProblem: true }
  const leaveAsItIs = async () => {
    if (isDeciding) return
    setIsDeciding(true)
    say(undefined)
    try {
      await decide(slug, { status: 'fine', seen: reports })
    } catch (error) {
      setIsDeciding(false)
      if (statusOf(error) !== 409) return say(failed)
      await revalidate()
      return say({ text: text.moreReports })
    }
    sayNext({
      text: text.isFine(title, state === 'open'),
      undo: async (sayThen) => {
        try {
          await decide(slug, { status: 'pending' })
          await revalidate()
          sayThen({ text: text.pendingAgain(title) })
        } catch {
          sayThen(failed)
        }
      },
    })
    await navigate('/reports')
  }
  return (
    <section className="block block--short" aria-labelledby="decide">
      <h2 className="block__title" id="decide">
        {text.whatToDo}
      </h2>
      <div className="sharing__part">
        <p className="sharing__text">{text.decide[status]}</p>
        {status === 'pending' && (
          <div className="decide__do">
            <button
              type="button"
              className="button"
              aria-disabled={isDeciding || undefined}
              onClick={() => void leaveAsItIs()}
            >
              {text.fine}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function Facts({ form }: { form: FormToReview }) {
  const { slug, title, owner, isOfGroup, ownerEmail, createdAt, needsAccount, isLimited, others } = form
  const { submissions, lastSubmissionAt } = form
  const { facts } = text
  const { facts: known } = messages.handover
  const who = !needsAccount ? 'anyone' : isLimited ? 'list' : 'account'
  const all: [string, ReactNode][] = [
    [
      text.columns.owner,
      <>
        {isOfGroup ? facts.group(owner) : owner}
        {ownerEmail && (
          <>
            <br />
            <a href={mailTo(ownerEmail, title)}>{ownerEmail}</a>
          </>
        )}
      </>,
    ],
    [facts.created, shortDate(new Date(createdAt))],
    [known.address, `${location.host}/${slug}`],
    [facts.whoAnswers, facts.who[who]],
    [known.submissions, known.total(submissions, lastSubmissionAt && atTime(new Date(lastSubmissionAt)))],
    [facts.others, facts.total(others)],
  ]
  return (
    <section className="block block--short" aria-labelledby="facts">
      <h2 className="block__title" id="facts">
        {facts.title}
      </h2>
      <dl className="facts-list">
        {all.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
