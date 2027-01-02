import type { ExpectedAnswers, ReminderProposal } from '@kaduforms/api'
import { Link, useLoaderData, useLocation, useNavigate, useRevalidator } from 'react-router'
import { remindWhoIsInCharge, sampleOfReminder, statusOf } from '../api.ts'
import { Bold } from '../invite/bold.tsx'
import { FieldProblem, MailingForm } from '../invite/mailing-form.tsx'
import { messages } from '../messages.ts'
import { whoToRemind, writeExpectedView } from './expected-view.ts'
import { useManagedForm } from './form-layout.tsx'
import { sayNext } from './notice-line.tsx'

const { remind: text } = messages.expected

export interface ToRemindWhoIsInCharge {
  question: ExpectedAnswers
  proposal: ReminderProposal
}

/** What the page before says that has been chosen. Without it, all that is missing. */
export interface ChosenToRemind {
  options: string[]
}

/** To write to who is in charge of what is missing. Each one receives all of theirs in one email. */
export function RemindInChargePage() {
  const { slug } = useManagedForm()
  const { question, proposal } = useLoaderData<ToRemindWhoIsInCharge>()
  const chosen = (useLocation().state as ChosenToRemind | null)?.options
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const found = whoToRemind(question, chosen)
  const total = found.emails.length
  const isTooMany = total > proposal.left
  const back = `/manage/${slug}/missing${writeExpectedView({ question: question.id })}`
  return (
    <MailingForm
      sample={sampleOfReminder(slug, question.id, chosen && found.first)}
      proposal={proposal}
      title={text.title}
      back={{ to: back, text: messages.expected.title }}
      help={text.messageHelp}
      action={text.send(total)}
      isOff={total === 0 || isTooMany}
      note={text.note}
      question={{ title: text.ask(total), detail: text.askDetail }}
      onSend={async (mailing) => {
        try {
          await remindWhoIsInCharge(slug, question.id, { ...mailing, ...(chosen && { options: chosen }) })
        } catch (error) {
          if (statusOf(error) !== 409) throw error
          // It has been closed, or somebody else has just done it: what is asked for again says it.
          return revalidate()
        }
        sayNext({ text: text.sent(total) })
        return navigate(back)
      }}
    >
      <div className="sharing__part">
        <p>
          <Bold>{text.to(total)}</Bold>
        </p>
        {total > 0 && <p className="remind__who">{text.who(found.emails)}</p>}
        {isTooMany && <FieldProblem id="to-problem">{text.tooMany(proposal.left)}</FieldProblem>}
        {chosen && (
          <p className="sharing__text">
            {text.onlyOf(found.options)}{' '}
            <Link to={`/manage/${slug}/missing/remind${writeExpectedView({ question: question.id })}`}>
              {text.toAll}
            </Link>
          </p>
        )}
        {found.notYet > 0 && <p className="sharing__text">{text.notYet(found.notYet)}</p>}
        {found.optedOut > 0 && <p className="sharing__text">{text.optedOut(found.optedOut)}</p>}
        {found.ofNobody > 0 && (
          <p className="sharing__text">
            {text.ofNobody(found.ofNobody)}{' '}
            <Link
              to={`/manage/${slug}/missing${writeExpectedView({ question: question.id, show: 'nobody' })}`}
            >
              {text.seeThem(found.ofNobody)}
            </Link>
          </p>
        )}
      </div>
    </MailingForm>
  )
}
