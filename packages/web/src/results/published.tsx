import { canEdit, type PublicResultsState } from '@kaduforms/api'
import { type ReactNode, useState } from 'react'
import { Link, useRevalidator } from 'react-router'
import { publishResults, retireResults, statusOf } from '../api.ts'
import { Confirm } from '../manage/confirm.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import type { Notice } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { AddressField, CodeField } from '../share/copy.tsx'
import { codeFor } from '../share/embed.tsx'
import { addressOf } from '../share/share-address.tsx'
import { atTime } from '../when.ts'

const text = messages.publicResults

/** The way to publish them, or why not yet. */
export function PublishResults({ isEnough }: { isEnough: boolean }) {
  const { slug } = useManagedForm()
  const content = (
    <>
      <Icon name="web" />
      {text.publish}
    </>
  )
  if (isEnough)
    return (
      <Link className="button" to={`/manage/${slug}/public-results`}>
        {content}
      </Link>
    )
  return (
    <button type="button" className="button" aria-disabled="true" aria-describedby="few">
      {content}
    </button>
  )
}

interface Props {
  state: PublicResultsState
  say: (notice: Notice | undefined) => void
}

/** The results that anybody can read: how they are, where they are, and what can be done with them. */
export function PublishedResults({ state, say }: Props) {
  const { slug, title, role, stopped } = useManagedForm()
  const { notSeen, notSeenForGood } = messages.managedForm.stopped
  const { takenAt, total, arrived } = state
  const path = `${slug}/results`
  const [before, after] = text.seen
  return (
    <section className="block published" aria-labelledby="published">
      <h3 className="block__title" id="published">
        {text.title}
      </h3>
      <div className="published__body">
        <div className="published__what">
          <p>
            {before} <time dateTime={takenAt}>{atTime(new Date(takenAt))}</time>
            {after} <strong>{messages.results.count(total)}</strong>.{' '}
            {arrived > 0 && (
              <>
                {text.arrived(arrived)} <strong>{text.more(arrived)}</strong>.
              </>
            )}
          </p>
          {stopped && <p>{stopped.isForGood ? notSeenForGood : notSeen}</p>}
          {canEdit(role) && <Actions state={state} say={say} />}
        </div>
        <div className="published__where">
          <AddressField label={text.address} value={addressOf(path)}>
            <a className="button" href={`/${path}`} target="_blank" rel="noreferrer">
              {text.open} <span className="visually-hidden">{text.openHeard}</span>
              <Icon name="open" />
            </a>
          </AddressField>
          <details className="fold">
            <summary>
              <span className="question__label">{text.embed}</span>
              <Icon name="menu" />
            </summary>
            <div className="fold__body">
              <CodeField label={text.code} value={codeFor(path, text.frame(title), 900)} />
            </div>
          </details>
        </div>
      </div>
    </section>
  )
}

function Actions({ state, say }: Props): ReactNode {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [isAsking, setIsAsking] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const { canUpdate, arrived, questions, quizParts = [], message } = state
  const update = async () => {
    if (!canUpdate || isUpdating) return
    setIsUpdating(true)
    try {
      const { state: next } = await publishResults(slug, {
        questions,
        quizParts,
        ...(message && { message }),
      })
      await revalidate()
      say({ text: text.done.updated(messages.results.count(next!.total)) })
    } catch (error) {
      say({ text: statusOf(error) === 422 ? text.nothing : text.failed, isProblem: true })
    }
    setIsUpdating(false)
  }
  const restore = async () => {
    try {
      await retireResults(slug, false)
      await revalidate()
      say({ text: text.done.restored })
    } catch {
      say({ text: text.failed, isProblem: true })
    }
  }
  const retire = async () => {
    await retireResults(slug, true)
    await revalidate()
    say({ text: text.done.retired, undo: restore })
  }
  return (
    <>
      <div className="published__actions">
        {(canUpdate || arrived > 0) && (
          <button
            type="button"
            className="button"
            aria-disabled={!canUpdate || isUpdating || undefined}
            aria-describedby={canUpdate ? undefined : 'wait'}
            onClick={() => void update()}
          >
            <Icon name="repeat" />
            {text.update}
          </button>
        )}
        <Link className="button" to={`/manage/${slug}/public-results`}>
          {text.change}
        </Link>
        <button type="button" className="button" aria-haspopup="dialog" onClick={() => setIsAsking(true)}>
          {text.retire}
        </button>
      </div>
      {!canUpdate && arrived > 0 && (
        <p className="prop__help" id="wait">
          {text.wait}
        </p>
      )}
      {isAsking && (
        <Confirm
          title={text.askRetire}
          detail={text.retireDetail}
          action={text.retire}
          onConfirm={retire}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  )
}
