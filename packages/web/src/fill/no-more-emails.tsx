import type { Invitation } from '@kaduforms/api'
import { useEffect, useRef, useState } from 'react'
import { Link, useLoaderData } from 'react-router'
import { optOut } from '../api.ts'
import { InLanguage, useTranslated, useWords } from '../words/reading-in.tsx'
import { FormFrame } from './form-frame.tsx'

export interface Invited {
  code: string
  invitation: Invitation
}

/** Where the emails of a form say that somebody can stop receiving them. */
export function NoMoreEmails() {
  const invited = useLoaderData<Invited>()
  return (
    <InLanguage form={invited.invitation}>
      <Choice {...invited} />
    </InLanguage>
  )
}

/** It is asked: some programs of email open the links by themselves, to see whether they are dangerous. */
function Choice({ code, invitation }: Invited) {
  const { noMoreEmails: text } = useWords()
  const form = useTranslated(invitation)
  const [isOut, setIsOut] = useState(invitation.hasOptedOut)
  const [status, setStatus] = useState<'saving' | 'failed'>()
  const heading = useRef<HTMLHeadingElement>(null)
  const wasOut = useRef(isOut)
  useEffect(() => {
    if (wasOut.current !== isOut) heading.current?.focus()
    wasOut.current = isOut
  }, [isOut])
  const choose = async (next: boolean) => {
    if (status === 'saving') return
    setStatus('saving')
    try {
      await optOut(code, next)
      setIsOut(next)
      setStatus(undefined)
    } catch {
      setStatus('failed')
    }
  }
  const { slug, isClosed, closesAt } = form
  const title = isOut ? text.done : text.title
  const detail = isOut ? (isClosed ? undefined : text.still) : text.detail
  const choice = (
    <button
      type="button"
      className={`button${isOut ? '' : ' button--primary'}`}
      aria-disabled={status === 'saving' || undefined}
      onClick={() => void choose(!isOut)}
    >
      {isOut ? text.again : text.action}
    </button>
  )
  const toForm = !isClosed && (
    <Link className="button" to={`/${slug}?i=${encodeURIComponent(code)}`}>
      {text.goToForm}
    </Link>
  )
  return (
    <FormFrame form={form} part={title} closesAt={closesAt}>
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title" ref={heading} tabIndex={-1}>
            {title}
          </h2>
          {detail && <p className="message__text">{detail}</p>}
          <div role="alert">
            {status === 'failed' && <p className="notice notice--problem">{text.failed}</p>}
          </div>
          <div className="message__actions">
            {isOut ? (
              <>
                {toForm}
                {choice}
              </>
            ) : (
              <>
                {choice}
                {toForm}
              </>
            )}
          </div>
        </div>
      </div>
    </FormFrame>
  )
}
