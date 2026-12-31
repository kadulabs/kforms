import type { PublishedDraft } from '@kaduforms/api'
import { useEffect, useRef, useState } from 'react'
import { useRevalidator } from 'react-router'
import { cancelTemplateLink, createTemplateLink } from '../api.ts'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { type Notice, NoticeLine } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { atTime } from '../when.ts'
import { AddressField } from './copy.tsx'
import { addressOf } from './share-address.tsx'

const text = messages.share.template

/** For others to make their own copy of the form, and not to answer it. */
export function TemplateLink({ published }: { published: PublishedDraft }) {
  const { slug, template, stopped } = useManagedForm()
  const { notUsed, notUsedForGood } = messages.managedForm.stopped
  const { revalidate } = useRevalidator()
  const [notice, setNotice] = useState<Notice>()
  const [state, setState] = useState<'creating' | 'created' | 'asking'>()
  const field = useRef<HTMLInputElement>(null)
  // The button that was pressed is no longer there.
  useEffect(() => {
    if (template && state === 'created') field.current?.focus()
  }, [template, state])
  const create = async () => {
    if (state === 'creating') return
    setState('creating')
    setNotice(undefined)
    try {
      await createTemplateLink(slug)
      await revalidate()
      setState('created')
    } catch {
      setState(undefined)
      setNotice({ text: text.failed, isProblem: true })
    }
  }
  const cancel = async () => {
    await cancelTemplateLink(slug)
    await revalidate()
    setState(undefined)
    setNotice({ text: text.cancelled })
  }
  return (
    <section className="block block--short" aria-labelledby="template">
      <h3 className="block__title" id="template">
        {text.title}
      </h3>
      <div className="sharing__part">
        <NoticeLine notice={notice} />
        <p className="sharing__text">{text.detail}</p>
        {published.form.quiz && <p className="sharing__text">{text.withKeys}</p>}
        {template ? (
          <>
            {stopped && <p>{stopped.isForGood ? notUsedForGood : notUsed}</p>}
            <AddressField
              label={text.link}
              value={addressOf(`template/${template}`)}
              help={text.version(published.version, atTime(new Date(published.publishedAt)))}
              field={field}
            />
            <button
              type="button"
              className="button button--remove"
              aria-haspopup="dialog"
              onClick={() => setState('asking')}
            >
              <Icon name="remove" />
              {text.cancel}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="button"
            aria-disabled={state === 'creating' || undefined}
            onClick={() => void create()}
          >
            <Icon name="link" />
            {text.create}
          </button>
        )}
      </div>
      {state === 'asking' && (
        <Confirm
          title={text.ask}
          detail={
            <>
              <strong>{text.forEver}</strong>
              {text.afterwards}
            </>
          }
          action={text.cancel}
          isFinal
          onConfirm={cancel}
          onClose={() => setState((now) => (now === 'asking' ? undefined : now))}
        />
      )}
    </section>
  )
}
