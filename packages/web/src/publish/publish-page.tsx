import type { Draft, ManagedForm } from '@kforms/api'
import { type Form, languageName, languagesOf, progressOf } from '@kforms/core'
import { useEffect, useRef, useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { publishDraft, statusOf } from '../api.ts'
import { placeOfLanguage } from '../edit/history.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstallation, useInstitution } from '../pages/parts.tsx'
import { termOf } from '../settings/term.ts'
import { ShareAddress } from '../share/share-address.tsx'
import { atTime } from '../when.ts'
import { type Change, changesOf } from './changes.ts'
import { saveFile } from './definition-file.ts'
import { type ToCorrect, toCorrect, withFiles } from './mistakes.ts'
import { toFill } from './to-fill.ts'

const text = messages.publish

/** To publish what has been written. */
export function PublishPage() {
  const institution = useInstitution()
  const { title } = useManagedForm()
  const draft = useLoaderData<Draft>()
  return (
    <main className="page publish">
      <title>{`${text.publish} · ${title} · ${institution}`}</title>
      <Publication draft={draft} />
      <div className="publish__side">
        <Answering />
        <DefinitionFile draft={draft} />
      </div>
    </main>
  )
}

/** What there is to correct, what is going to change or what is already published: one of the three. */
function Publication({ draft: { form, revision, published } }: { draft: Draft }) {
  const managed = useManagedForm()
  const { slug, state, submissions, needsAccount, isLimited } = managed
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

  const { files } = useInstallation()
  const mistakes = [...toCorrect(form), ...(files ? [] : withFiles(form))]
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
              : state === 'scheduled'
                ? `${termOf(managed)} ${text.done.scheduled}`
                : text.done[state === 'open' ? 'open' : 'closed']}
          </p>
          <ShareAddress />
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
          : text.firstTime(`${location.host}/${slug}`, whoOf({ needsAccount, isLimited }))}
      </p>
      <Problem problem={problem} />
      <ToFill slug={slug} form={form} />
      {changes && <Changes changes={changes} submissions={submissions} />}
      <HalfTranslated slug={slug} form={form} />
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

/** What came between brackets in a template, and nobody has written. It can be published with it. */
function ToFill({ slug, form }: { slug: string; form: Form }) {
  const pending = toFill(form)
  if (pending.length === 0) return null
  return (
    <section className="block block--short" aria-labelledby="to-fill">
      <h3 className="block__title" id="to-fill">
        {text.toFill.title}
      </h3>
      <ul className="form-list">
        {pending.map(({ blanks, where, part = '' }) => (
          <li key={part} className="form-list__item">
            <Link className="form-list__link" to={{ pathname: `/manage/${slug}/edit`, hash: part }}>
              {text.toFill.what(blanks[0]!, blanks.length - 1)}
            </Link>
            <p className="form-list__summary">{where}</p>
          </li>
        ))}
      </ul>
      <p className="publish__note">{text.toFill.detail}</p>
    </section>
  )
}

/** The languages that are offered and where something is still to be done. It can be published without it. */
function HalfTranslated({ slug, form }: { slug: string; form: Form }) {
  const [, ...others] = languagesOf(form)
  const pending = others
    .map((language) => ({ language, ...progressOf(form, language) }))
    .filter(({ missing, old }) => missing + old > 0)
  if (pending.length === 0) return null
  return (
    <section className="block block--short" aria-label={text.halfTranslated.title}>
      <ul className="form-list">
        {pending.map(({ language, missing, old }) => (
          <li key={language} className="form-list__item">
            <Link
              className="form-list__link"
              to={{ pathname: `/manage/${slug}/edit`, hash: placeOfLanguage(language) }}
            >
              {text.halfTranslated.what(languageName(language), missing, old)}
            </Link>
            <p className="form-list__summary">
              {missing > 0
                ? text.halfTranslated.missing(languageName(form.language))
                : text.halfTranslated.old}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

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

/** Who can answer, as it is chosen in its settings. */
const whoOf = ({ needsAccount, isLimited }: Pick<ManagedForm, 'needsAccount' | 'isLimited'>) =>
  !needsAccount ? 'anyone' : isLimited ? 'list' : 'account'

/** What is decided in another page, and matters to who is going to publish it. */
function Answering() {
  const form = useManagedForm()
  const { slug, state, needsAccount, isLimited, allowed, isAnonymous, isOnce, isListed, notified } = form
  const term = state !== 'closed' && termOf(form)
  const who = whoOf({ needsAccount, isLimited })
  const { answering } = text
  return (
    <section className="block block--short" aria-labelledby="answering">
      <h3 className="block__title" id="answering">
        {answering.title}
      </h3>
      <div className="publish__part">
        {state !== 'draft' && <FormState state={state} />}
        <ul className="publish__settings">
          <li>{who === 'anyone' ? answering.anyone : answering[who](isAnonymous, isOnce)}</li>
          {who === 'list' && allowed === 0 && <li>{answering.emptyList}</li>}
          {term && <li>{term}</li>}
          <li>{isListed ? answering.listed : answering.notListed}</li>
        </ul>
        <Link className="button" to={`/manage/${slug}/settings`}>
          {answering.change}
        </Link>
      </div>
      {state !== 'draft' && notified !== undefined && (
        <p className="publish__note publish__notices">
          {answering.notified(notified)}{' '}
          <Link to={`/manage/${slug}/members`}>
            {notified === 0 ? answering.choose : answering.changeNotified}
          </Link>
        </p>
      )}
    </section>
  )
}

function DefinitionFile({ draft: { form } }: { draft: Draft }) {
  const { slug } = useManagedForm()
  const [problem, setProblem] = useState<string>()
  const save = () => {
    setProblem(undefined)
    saveFile(slug, form).catch(() => setProblem(text.file.failed))
  }
  return (
    <section className="block block--short" aria-labelledby="definition">
      <h3 className="block__title" id="definition">
        {text.file.title}
      </h3>
      <div className="publish__part">
        <p>{text.file.detail}</p>
        <button type="button" className="button" onClick={save}>
          <Icon name="download" />
          {text.file.download}
        </button>
        <Problem problem={problem} />
      </div>
    </section>
  )
}
