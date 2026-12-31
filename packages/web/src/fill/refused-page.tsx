import type { RefusedForm } from '@kforms/api'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { signInAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { atTime } from '../when.ts'
import { ChangeAccount } from './change-account.tsx'
import { Deadline, FormCard } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'
import { LongText } from './rich-text.tsx'

const text = messages.refused

/** Who cannot answer has to know that it is this form, why, and what can be done. */
export function RefusedPage({ form }: { form: RefusedForm }) {
  const { title, detail, action, message } = whatToSay(form)
  return (
    <FormFrame
      form={form}
      part={title}
      side={
        <div className="form-intro">
          <h1>{form.title}</h1>
          {form.description && (
            <LongText
              className="form-intro__about"
              text={form.description}
              marks={form.format?.description}
            />
          )}
          <FormCard form={form} />
        </div>
      }
    >
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{title}</h2>
          {message === undefined ? (
            <p className="message__text">{detail}</p>
          ) : (
            <LongText className="message__text" text={message} />
          )}
          {action}
        </div>
      </div>
    </FormFrame>
  )
}

function whatToSay(form: RefusedForm): {
  title: string
  detail?: ReactNode
  /** In place of the detail, what its owner has written. */
  message?: string | undefined
  action?: ReactNode
} {
  const { slug, reason, own, isAnonymous, isMaybeRunning, account, contact, message } = form
  if (reason === 'not_signed_in')
    return {
      title: text.signIn.title,
      detail: isAnonymous ? text.signIn.anonymous : text.signIn.named,
      action: (
        <a className="button button--primary" href={signInAddress(`/${slug}`)}>
          {text.signIn.action}
        </a>
      ),
    }
  if (reason === 'already_answered')
    return own ? alreadyOwn(own) : isMaybeRunning ? text.already.elsewhere : text.already
  if (reason === 'not_open_yet') return { title: text.notYet.title, detail: <Term {...form} /> }
  const { title, detail, askContact } = text.closed
  const hasContact = Boolean(contact?.trim())
  if (reason === 'not_allowed')
    return {
      title: text.notAllowed.title,
      detail: text.notAllowed.detail(account!, hasContact),
      action: (
        <ChangeAccount className="button" address={`/${slug}`}>
          {text.notAllowed.action}
        </ChangeAccount>
      ),
    }
  return { title, detail: hasContact ? askContact : detail, message }
}

const alreadyOwn = ({ number, submittedAt, canChange }: NonNullable<RefusedForm['own']>) => ({
  title: text.already.title,
  detail: text.already.detailWhen(atTime(new Date(submittedAt)), canChange),
  action: (
    <Link className="button button--primary" to={`/sent/${number}`}>
      {canChange ? text.already.seeOrChange : text.already.see}
    </Link>
  ),
})

function Term({ opensAt, closesAt }: RefusedForm) {
  return (
    <>
      {text.notYet.opens} <Deadline date={opensAt!} />
      {closesAt && (
        <>
          {' '}
          {text.notYet.closes} <Deadline date={closesAt} />
        </>
      )}
      .
    </>
  )
}
