import type { OpenedHandover } from '@kaduforms/api'
import { type ReactNode, useState } from 'react'
import { Link, useLoaderData, useNavigate } from 'react-router'
import { acceptHandover, declineHandover, statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon, MessagePage, useInstitution } from '../pages/parts.tsx'
import { atTime, dayBefore } from '../when.ts'
import { FormState } from './form-state.tsx'
import { CheckList } from './hand-over-page.tsx'
import { type Notice, NoticeLine, sayNext } from './notice-line.tsx'
import { mailTo } from './owner.tsx'

const text = messages.handover

/** A form that somebody wants to hand over to who has signed in, before it says whether it takes it. Nothing if it cannot any more. */
export function HandoverPage() {
  const handover = useLoaderData<OpenedHandover | null>()
  return handover ? <Offer handover={handover} /> : <Gone />
}

const Gone = () => (
  <MessagePage title={text.gone.title} detail={text.gone.detail}>
    <Link className="button button--primary" to="/manage">
      {messages.managedForm.goToMyForms}
    </Link>
  </MessagePage>
)

function Offer({ handover }: { handover: OpenedHandover }) {
  const { slug, title: written, by, byEmail, group, from, until, roleAfter, state } = handover
  const institution = useInstitution()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'answering' | 'gone'>()
  const [notice, setNotice] = useState<Notice>()
  const title = written.trim() || messages.myForms.untitled
  const question = text.title(group !== undefined)
  const answer = async (isYes: boolean) => {
    if (status) return
    setStatus('answering')
    setNotice(undefined)
    try {
      await (isYes ? acceptHandover : declineHandover)(slug)
    } catch (error) {
      const isGone = statusOf(error) === 404
      setStatus(isGone ? 'gone' : undefined)
      if (!isGone) setNotice({ text: messages.members.failed, isProblem: true })
      return
    }
    sayNext(
      isYes
        ? {
            text: text.accepted(title, group),
            link: { to: `/manage/${slug}/members`, text: text.seeWho },
          }
        : { text: text.declined(title, from ?? by) },
    )
    await navigate('/manage', { replace: true })
  }
  if (status === 'gone') return <Gone />
  return (
    <main className="page page--list page--passing">
      <title>{`${question} · ${institution}`}</title>
      <Link className="back" to="/manage">
        <Icon name="back" />
        {messages.manage.myForms}
      </Link>
      <div className="sharing__intro">
        <h1 className="toolbar__title">{question}</h1>
        <p className="page__text">
          <strong>{by}</strong>
          {text.wants(group)} {text.until(dayBefore(new Date(until)), group !== undefined)}
          {byEmail && (
            <>
              {text.write[0]}
              <a href={mailTo(byEmail, title)}>{text.write[1]}</a>
              {text.write[2]}
            </>
          )}
        </p>
      </div>
      <NoticeLine notice={notice} />
      <div className="passing">
        <section className="block block--short" aria-labelledby="which">
          <h2 className="block__title" id="which">
            {title}
          </h2>
          <Facts handover={handover} />
          {state === 'open' && (
            <p className="publish__note publish__notices">
              <a href={`/${slug}`} target="_blank" rel="noreferrer">
                {text.see}
                <span className="visually-hidden"> {messages.managedForm.newTab}</span>
              </a>
            </p>
          )}
        </section>
        <section className="block block--short" aria-labelledby="yours">
          <h2 className="block__title" id="yours">
            {text.outcome.title(group !== undefined)}
          </h2>
          <div className="sharing__part">
            <CheckList
              items={[
                text.outcome.can(group !== undefined),
                text.outcome.care(group !== undefined),
                text.outcome.after(from ? `«${from}»` : by, roleAfter),
              ]}
            />
          </div>
        </section>
        <div className="passing__do">
          {group === undefined ? (
            <button
              type="button"
              className="button"
              aria-disabled={status === 'answering' || undefined}
              onClick={() => void answer(false)}
            >
              {text.decline}
            </button>
          ) : (
            <Link className="button" to="/manage">
              {text.notNow}
            </Link>
          )}
          <button
            type="button"
            className="button button--primary"
            aria-disabled={status === 'answering' || undefined}
            onClick={() => void answer(true)}
          >
            {text.accept(group !== undefined)}
          </button>
        </div>
      </div>
    </main>
  )
}

function Facts({ handover }: { handover: OpenedHandover }) {
  const { slug, state, submissions, lastSubmissionAt, people, groups, contact } = handover
  const { facts } = text
  const all: [string, ReactNode][] = [
    [facts.address, `${location.host}/${slug}`],
    [facts.state, <FormState key="state" state={state} />],
    [facts.submissions, facts.total(submissions, lastSubmissionAt && atTime(new Date(lastSubmissionAt)))],
    [facts.who, facts.members(people, groups)],
    ...(contact ? [[facts.contact, contact] as [string, ReactNode]] : []),
  ]
  return (
    <dl className="facts-list">
      {all.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
