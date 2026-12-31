import type { RefusedForm } from '@kforms/api'
import type { ReactNode } from 'react'
import { signInAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { ChangeAccount } from './change-account.tsx'
import { FormCard } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'

const text = messages.refused

/** Who cannot answer has to know that it is this form, why, and what can be done. */
export function RefusedPage({ form }: { form: RefusedForm }) {
  const { title, detail, action } = whatToSay(form)
  return (
    <FormFrame
      form={form}
      part={title}
      side={
        <div className="form-intro">
          <h1>{form.title}</h1>
          {form.description && <p className="form-intro__about">{form.description}</p>}
          <FormCard form={form} />
        </div>
      }
    >
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{title}</h2>
          <p className="message__text">{detail}</p>
          {action}
        </div>
      </div>
    </FormFrame>
  )
}

function whatToSay({ slug, reason, isAnonymous, account, contact }: RefusedForm): {
  title: string
  detail: string
  action?: ReactNode
} {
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
  if (reason === 'already_answered') return text.already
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
  return { title, detail: hasContact ? askContact : detail }
}
