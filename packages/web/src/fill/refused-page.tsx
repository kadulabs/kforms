import type { Installation, RefusedForm } from '@kaduforms/api'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { signInAddress } from '../api.ts'
import { useInstallation } from '../pages/parts.tsx'
import { useTranslated, useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import { atTime, longDay } from '../when.ts'
import { ChangeAccount } from './change-account.tsx'
import { Deadline } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'
import { OwnerMessage } from './owner-message.tsx'

/** Who cannot answer has to know that it is this form, why, and what can be done. */
export function RefusedPage({ form: whole }: { form: RefusedForm }) {
  const form = useTranslated(whole)
  const words = useWords()
  const isStopped = form.reason === 'suspended' || form.reason === 'closed_by_institution'
  const { title, detail, action, message } = whatToSay(form, words, useInstallation())
  return (
    <FormFrame form={form} part={title} isStopped={isStopped}>
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{title}</h2>
          {message === undefined ? (
            <p className="message__text">{detail}</p>
          ) : (
            <OwnerMessage className="message__text" message={message} messageIn={form.messageIn} />
          )}
          {action}
        </div>
      </div>
    </FormFrame>
  )
}

function whatToSay(
  form: RefusedForm,
  words: Words,
  { institution, contact: help }: Pick<Installation, 'institution' | 'contact'>,
): {
  title: string
  detail?: ReactNode
  /** In place of the detail, what its owner has written. */
  message?: string | undefined
  action?: ReactNode
} {
  const { slug, reason, own, isAnonymous, isMaybeRunning, account, contact, message } = form
  const { refused: text } = words
  if (reason === 'delivered') return delivered(form, words)
  if (reason === 'suspended') {
    const { title, detail, later, laterOrWrite } = text.suspended
    return {
      title,
      detail: (
        <>
          {detail(institution)} {help ? <WriteTo email={help} words={laterOrWrite} /> : later}
        </>
      ),
    }
  }
  if (reason === 'closed_by_institution') {
    const { title, detail, write } = text.stopped
    return {
      title,
      detail: (
        <>
          {detail(institution)} {help && <WriteTo email={help} words={write} />}
        </>
      ),
    }
  }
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
    return own ? alreadyOwn(own, words) : isMaybeRunning ? text.already.elsewhere : text.already
  if (reason === 'full') return text.full
  if (reason === 'complete') return text.complete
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

/** Nobody answers it: each person only reads its own. */
function delivered({ slug, received, account, contact }: RefusedForm, words: Words) {
  const { delivered: text, signIn, notAllowed } = words.refused
  if (!received)
    return {
      ...text.signIn,
      action: (
        <a className="button button--primary" href={signInAddress(`/${slug}`)}>
          {signIn.action}
        </a>
      ),
    }
  if (received.length === 0)
    return {
      title: text.nothing.title,
      detail: text.nothing.detail(account!, Boolean(contact?.trim())),
      action: (
        <ChangeAccount className="button" address={`/${slug}`}>
          {notAllowed.action}
        </ChangeAccount>
      ),
    }
  const [first, ...others] = received
  if (others.length === 0)
    return {
      title: text.received.title,
      action: (
        <Link className="button button--primary" to={`/sent/${first!.number}`}>
          {text.received.read}
        </Link>
      ),
    }
  return {
    title: text.received.title,
    detail: text.received.several(received.length),
    action: (
      <ul className="received">
        {received.map(({ number, submittedAt }) => (
          <li key={number}>
            <Link to={`/sent/${number}`}>
              {text.received.one(number, longDay(new Date(submittedAt), words))}
            </Link>
          </li>
        ))}
      </ul>
    ),
  }
}

export const WriteTo = ({ email, words: [before, after] }: { email: string; words: [string, string] }) => (
  <>
    {before} <a href={`mailto:${email}`}>{email}</a>
    {after}
  </>
)

const alreadyOwn = ({ number, submittedAt, canChange }: NonNullable<RefusedForm['own']>, words: Words) => ({
  title: words.refused.already.title,
  detail: words.refused.already.detailWhen(atTime(new Date(submittedAt), words), canChange),
  action: (
    <Link className="button button--primary" to={`/sent/${number}`}>
      {canChange ? words.refused.already.seeOrChange : words.refused.already.see}
    </Link>
  ),
})

function Term({ opensAt, closesAt }: RefusedForm) {
  const { notYet: text } = useWords().refused
  return (
    <>
      {text.opens} <Deadline date={opensAt!} />
      {closesAt && (
        <>
          {' '}
          {text.closes} <Deadline date={closesAt} />
        </>
      )}
      .
    </>
  )
}
