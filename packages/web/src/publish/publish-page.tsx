import type { Draft, FormSettings } from '@kforms/api'
import { useEffect, useRef, useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { changeSettings, publishDraft, statusOf } from '../api.ts'
import { CheckProperty } from '../edit/fields.tsx'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { ShareAddress } from '../manage/share-address.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { atTime } from '../when.ts'
import { type Change, changesOf } from './changes.ts'
import { saveFile } from './definition-file.ts'
import { type ToCorrect, toCorrect } from './mistakes.ts'

const text = messages.publish

/** To publish what has been written, and to decide whether it receives submissions. */
export function PublishPage() {
  const institution = useInstitution()
  const { title, state } = useManagedForm()
  const draft = useLoaderData<Draft>()
  return (
    <main className="page publish">
      <title>{`${text.publish} · ${title} · ${institution}`}</title>
      <Publication draft={draft} />
      <div className="publish__side">
        {state !== 'draft' && <Receiving />}
        <InHomePage />
        <DefinitionFile draft={draft} />
      </div>
    </main>
  )
}

/** What there is to correct, what is going to change or what is already published: one of the three. */
function Publication({ draft: { form, revision, published } }: { draft: Draft }) {
  const { slug, state, submissions } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [problem, setProblem] = useState<string>()
  const [isPublishing, setIsPublishing] = useState(false)
  /** The version that has just been published here. */
  const [justNow, setJustNow] = useState<number>()
  const heading = useRef<HTMLHeadingElement>(null)
  const isJustNow = justNow !== undefined && justNow === published?.version
  // The button that was pressed is no longer there.
  useEffect(() => {
    if (isJustNow) heading.current?.focus()
  }, [isJustNow])

  const mistakes = toCorrect(form)
  const changes = published && changesOf(published.form, form, submissions)
  const publish = async () => {
    if (isPublishing) return
    setIsPublishing(true)
    setProblem(undefined)
    try {
      const { version } = await publishDraft(slug, revision)
      await revalidate()
      setJustNow(version)
    } catch (error) {
      const isOther = [409, 422].includes(statusOf(error) ?? 0)
      if (isOther) await revalidate()
      setProblem(isOther ? text.changedElsewhere : text.failed)
    }
    setIsPublishing(false)
  }

  if (published && changes?.length === 0)
    return (
      <div>
        <section className="block block--short receipt">
          <h2 ref={heading} tabIndex={-1}>
            {isJustNow && (
              <svg className="receipt__mark" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="10" r="8" />
                <path d="m6.5 10.2 2.4 2.4 4.6-5" />
              </svg>
            )}
            {(isJustNow ? text.done : text.nothingNew).title(published.version)}
          </h2>
          <p className="page__text">
            {!isJustNow
              ? text.nothingNew.detail(atTime(new Date(published.publishedAt)))
              : state === 'open'
                ? text.done.open
                : text.done.closed}
          </p>
          <ShareAddress slug={slug} />
          <div className="receipt__actions">
            {state === 'open' && (
              <a className="button" href={`/${slug}`} target="_blank" rel="noreferrer">
                {messages.managedForm.open}
                <span className="visually-hidden"> {messages.managedForm.newTab}</span>
                <Icon name="open" />
              </a>
            )}
            <Link className="button" to={`/manage/${slug}`}>
              {messages.edit.narrow.seeSubmissions}
            </Link>
          </div>
        </section>
      </div>
    )
  if (mistakes.length > 0)
    return (
      <div>
        <h2 className="toolbar__title">{text.toCorrect(mistakes.length)}</h2>
        <p className="page__text">
          {text.toCorrectDetail} {published && text.meanwhile(published.version)}
        </p>
        <Problem problem={problem} />
        <Mistakes slug={slug} mistakes={mistakes} />
      </div>
    )
  const next = published ? text.publishVersion(published.version + 1) : text.publish
  return (
    <div>
      <h2 className="toolbar__title">{next}</h2>
      <p className="page__text">
        {published
          ? text.replaces(published.version, atTime(new Date(published.publishedAt)))
          : text.firstTime(`${location.host}/${slug}`)}
      </p>
      <Problem problem={problem} />
      {changes && <Changes changes={changes} submissions={submissions} />}
      <div className="publish__actions">
        <button
          type="button"
          className="button button--primary"
          aria-disabled={isPublishing || undefined}
          onClick={() => void publish()}
        >
          {isPublishing ? text.publishing : next}
        </button>
      </div>
    </div>
  )
}

const Problem = ({ problem }: { problem: string | undefined }) => (
  <div role="alert">{problem && <p className="notice notice--problem">{problem}</p>}</div>
)

const Mistakes = ({ slug, mistakes }: { slug: string; mistakes: ToCorrect[] }) => (
  <div className="block block--short">
    <ul className="form-list">
      {mistakes.map(({ what, where, part = '', field = '' }) => (
        <li key={`${part} ${field} ${what}`} className="form-list__item">
          <Link
            className="form-list__link"
            to={{ pathname: `/manage/${slug}/edit`, hash: part }}
            state={{ field }}
          >
            {what}
          </Link>
          <p className="form-list__summary">{where}</p>
        </li>
      ))}
    </ul>
  </div>
)

const Changes = ({ changes, submissions }: { changes: Change[]; submissions: number }) => (
  <section className="block block--short" aria-labelledby="changes">
    <h3 className="block__title" id="changes">
      {text.changes.title}
    </h3>
    <ul>
      {changes.map(({ id, kind, name, detail }) => (
        <li key={`${kind} ${id}`} className="change">
          <span className="change__kind">{kind}</span>
          <p>
            <strong>{name}</strong> {detail}
          </p>
        </li>
      ))}
    </ul>
    {submissions > 0 && <p className="publish__note">{text.changes.kept(submissions)}</p>}
  </section>
)

/** Change what is decided apart from what the form says. */
function useSettings() {
  const { slug } = useManagedForm()
  const { revalidate } = useRevalidator()
  const [hasFailed, setHasFailed] = useState(false)
  const set = async (settings: FormSettings) => {
    setHasFailed(false)
    try {
      await changeSettings(slug, settings)
      await revalidate()
    } catch {
      setHasFailed(true)
    }
  }
  return {
    set: (settings: FormSettings) => void set(settings),
    problem: hasFailed ? text.notChanged : undefined,
  }
}

function Receiving() {
  const { slug, state, notified } = useManagedForm()
  const { set, problem } = useSettings()
  const isOpen = state === 'open'
  return (
    <section className="block block--short" aria-labelledby="receiving">
      <h3 className="block__title" id="receiving">
        {text.receiving.title}
      </h3>
      <div className="publish__part">
        <div role="status">
          <FormState state={state} />
          <p>{isOpen ? text.receiving.open : text.receiving.closed}</p>
        </div>
        <button type="button" className="button" onClick={() => set({ state: isOpen ? 'closed' : 'open' })}>
          {isOpen ? text.receiving.close : text.receiving.openAgain}
        </button>
        <Problem problem={problem} />
      </div>
      {notified !== undefined && (
        <p className="publish__note publish__notices">
          {text.receiving.notified(notified)}{' '}
          <Link to={`/manage/${slug}/members`}>
            {notified === 0 ? text.receiving.choose : text.receiving.change}
          </Link>
        </p>
      )}
    </section>
  )
}

function InHomePage() {
  const { isListed } = useManagedForm()
  const { set, problem } = useSettings()
  return (
    <section className="block block--short" aria-labelledby="in-home">
      <h3 className="block__title" id="in-home">
        {text.home.title}
      </h3>
      <div className="publish__part">
        <CheckProperty
          label={text.home.show}
          help={text.home.detail}
          isChecked={isListed}
          onChange={(isChecked) => set({ isListed: isChecked })}
        />
        <Problem problem={problem} />
      </div>
    </section>
  )
}

function DefinitionFile({ draft: { form } }: { draft: Draft }) {
  const { slug } = useManagedForm()
  return (
    <section className="block block--short" aria-labelledby="definition">
      <h3 className="block__title" id="definition">
        {text.file.title}
      </h3>
      <div className="publish__part">
        <p>{text.file.detail}</p>
        <button type="button" className="button" onClick={() => saveFile(slug, form)}>
          <Icon name="download" />
          {text.file.download}
        </button>
      </div>
    </section>
  )
}
