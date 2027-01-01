import { type Form, textsOf } from '@kaduforms/core'
import { useState } from 'react'
import { Link } from 'react-router'
import { signInAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { ChangeList, signedChanges } from '../publish/change-list.tsx'
import { sinceTime } from '../when.ts'
import type { Arrival, SaveStatus } from './saver.ts'

const text = messages.edit
const { back, removed } = text.together

/** What others have done, that somebody has to know. */
export type News =
  | { kind: 'back'; arrival: Arrival; isResumed?: boolean }
  /** What was selected here. `before` still had it. */
  | {
      kind: 'removed'
      what: 'page' | 'team' | 'block' | 'question'
      name: string
      by?: string
      id: string
      before: Form
    }

interface Props {
  status: SaveStatus
  news: News | undefined
  /** What is kept in this browser would be lost with it. */
  isLost: boolean
  /** What is in the server, to know what is only here. */
  form: Form
  onRetry: () => void
  onRecover: (before: Form, id: string) => void
  onClose: () => void
}

/** Under the bar: what has just happened, or what is happening. Only one thing. */
export function Strip({ status, news, isLost, form, onRetry, onRecover, onClose }: Props) {
  return (
    <>
      <div role="alert">
        {status.kind === 'signed-out' && (
          <div className="conflict">
            <p>
              <strong>{text.signedOut.title}</strong> {text.signedOut.detail}
            </p>
            <div className="conflict__actions">
              <a className="button" href={signInAddress('/manage')} target="_blank" rel="noreferrer">
                {text.signedOut.signIn}
              </a>
              <button type="button" className="button" onClick={onRetry}>
                {text.retry}
              </button>
            </div>
          </div>
        )}
        {status.kind === 'not-allowed' && <NotAllowed form={form} saved={status.saved} />}
      </div>
      <div role="status">
        {status.kind === 'offline' ? (
          <div className="strip" id="strip">
            <p>
              <strong>{text.offline.title(sinceTime(status.since))}</strong>{' '}
              {isLost ? text.offline.notKept : text.offline.detail}
            </p>
          </div>
        ) : news?.kind === 'removed' ? (
          <div className="strip" id="strip">
            <p>
              <strong>
                {removed.who(news.by)} {removed.what[news.what]}«{news.name}»
              </strong>
              {isMasculine(news.what) ? removed.detailOfBlock : removed.detail}
            </p>
            <div className="strip__actions">
              <button type="button" className="button" onClick={() => onRecover(news.before, news.id)}>
                {isMasculine(news.what) ? removed.recoverBlock : removed.recover}
              </button>
              <button type="button" className="link-button" onClick={onClose}>
                {text.together.close}
              </button>
            </div>
          </div>
        ) : (
          news?.kind === 'back' && <Back {...news} onClose={onClose} />
        )}
      </div>
    </>
  )
}

/** In Spanish, «el bloque» and «el apartado», and not «la página». */
const isMasculine = (what: string) => what === 'block' || what === 'team'

function Back({ arrival, isResumed, onClose }: Extract<News, { kind: 'back' }> & { onClose: () => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const { changes, clashes, before, now, authors } = arrival
  const { mine, theirs } = changes
  const names = [...new Set(authors.map(({ name }) => name))]
  const theirChanges = theirs > 0 ? signedChanges(before, now, 0, authors) : []
  const detail =
    clashes > 0
      ? back.undecided(clashes, names)
      : theirs === 0
        ? back.mine(mine)
        : mine === 0
          ? back.theirs(theirs, names)
          : back.both(mine, theirs, names)
  return (
    <>
      <div className="strip" id="strip">
        <p>
          <strong>{isResumed ? back.resumed : back.title}</strong> {detail}
        </p>
        <div className="strip__actions">
          {theirChanges.length > 0 && clashes === 0 && (
            <button
              type="button"
              className="button"
              aria-expanded={isOpen}
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? back.hide : back.see}
            </button>
          )}
          <button type="button" className="link-button" onClick={onClose}>
            {text.together.close}
          </button>
        </div>
      </div>
      {isOpen && (
        <section className="strip__changes" aria-label={back.list}>
          <ChangeList changes={theirChanges} />
        </section>
      )}
    </>
  )
}

/** Nothing more can be saved, but what somebody has written does not have to be lost. */
function NotAllowed({ form, saved }: { form: Form; saved: Form }) {
  const [isCopied, setIsCopied] = useState<boolean>()
  const { notAllowed } = text
  const written = onlyIn(form, saved)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(written.join('\n\n'))
      setIsCopied(true)
    } catch {
      setIsCopied(false)
    }
  }
  return (
    <div className="conflict">
      <p>
        <strong>{notAllowed.title}</strong> {notAllowed.detail} {written.length > 0 && notAllowed.notSaved}{' '}
        {isCopied !== undefined && (isCopied ? notAllowed.copied : notAllowed.notCopied)}
      </p>
      <div className="conflict__actions">
        {written.length > 0 && (
          <button type="button" className="button" onClick={() => void copy()}>
            {notAllowed.copy}
          </button>
        )}
        <Link className="button" to="/manage">
          {notAllowed.goBack}
        </Link>
      </div>
    </div>
  )
}

/** What each text says, by its place. */
const allTexts = (form: Form): [string, string][] => [
  ...textsOf(form).map(({ key, text: says }): [string, string] => [key, says]),
  ...Object.entries(form.translations ?? {}).flatMap(([language, { texts }]) =>
    Object.entries(texts).map(([key, { text: says }]): [string, string] => [`${language}/${key}`, says]),
  ),
]
/** The texts that the other one does not have, in the languages of the form. */
function onlyIn(form: Form, other: Form): string[] {
  const known = new Map(allTexts(other))
  return allTexts(form).flatMap(([place, says]) => (known.get(place) === says ? [] : [says]))
}
