import {
  canEdit,
  type Draft,
  type ManagedForm,
  type OtherEditor,
  type PublishedDraft,
  type PublishedVersion,
  type Regraded,
} from '@kaduforms/api'
import {
  correctorOf,
  emailQuestionOf,
  findPart,
  type Form,
  keyChangesOf,
  languageName,
  languagesOf,
  progressOf,
  scoredIn,
  totalOf,
} from '@kaduforms/core'
import { useEffect, useRef, useState } from 'react'
import { Link, useLoaderData, useRevalidator } from 'react-router'
import { publishDraft, statusOf } from '../api.ts'
import { TextProperty } from '../edit/fields.tsx'
import { placeOfLanguage } from '../edit/history.ts'
import { nameOf } from '../edit/names.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { FormState } from '../manage/form-state.tsx'
import { knowsWho } from '../manage/knows-who.ts'
import { isToPractise } from '../manage/practice.ts'
import { readsWithoutName } from '../manage/score-reach.ts'
import { messages } from '../messages.ts'
import { Icon, useInstallation, useInstitution } from '../pages/parts.tsx'
import { termOf } from '../settings/term.ts'
import { ShareAddress } from '../share/share-address.tsx'
import { atTime } from '../when.ts'
import { ChangeList, type SignedChange, signedChanges } from './change-list.tsx'
import { saveFile } from './definition-file.ts'
import { type ToCorrect, toCorrect, withFiles } from './mistakes.ts'
import { type Again, Regrading } from './regrading.tsx'
import { notSaidOf, personalIn } from './personal.ts'
import { doubtsOfScore } from './score.ts'
import { secretsAskedIn } from './secrets.ts'
import { toFill } from './to-fill.ts'

const text = messages.publish

export interface ToPublish {
  draft: Draft
  /** Who else is editing it now. */
  people: OtherEditor[]
  /** What would happen to what has already been answered, if something else is right. */
  regraded?: Regraded
}

/** To publish what has been written. */
export function PublishPage() {
  const institution = useInstitution()
  const { title } = useManagedForm()
  const { draft, people, regraded } = useLoaderData<ToPublish>()
  return (
    <main className="page publish">
      <title>{`${text.publish} · ${title} · ${institution}`}</title>
      <Publication draft={draft} people={people} {...(regraded && { regraded })} />
      <div className="publish__side">
        <Answering form={draft.form} />
        {draft.published && <Versions {...draft.published} />}
        <DefinitionFile draft={draft} />
      </div>
    </main>
  )
}

/** What there is to correct, what is going to change or what is already published: one of the three. */
function Publication({ draft, people, regraded }: ToPublish) {
  const { form, published, authors } = draft
  const managed = useManagedForm()
  const { slug, state, stopped, submissions, role, notified } = managed
  const { revalidate } = useRevalidator()
  const [problem, setProblem] = useState<string>()
  const [isPublishing, setIsPublishing] = useState(false)
  /** The version that has just been published here. */
  const [justNow, setJustNow] = useState<PublishedVersion>()
  const [again, setAgain] = useState<Again>({ isAgain: true, isTold: true })
  const [note, setNote] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const isJustNow = justNow !== undefined && justNow.version === published?.version
  // The button that was pressed is no longer there.
  useEffect(() => {
    if (isJustNow) heading.current?.focus()
  }, [isJustNow])

  const { files } = useInstallation()
  const mistakes = [...toCorrect(form), ...(files ? [] : withFiles(form))]
  const keyChanges = published ? keyChangesOf(published.form, form) : []
  // Without a server of email, nobody is told.
  const found = regraded && { ...regraded, ...(notified === undefined && { tellable: 0 }) }
  const changes = published && signedChanges(published.form, form, submissions, authors)
  const publish = async () => {
    if (isPublishing) return
    setIsPublishing(true)
    setProblem(undefined)
    try {
      const isTold = again.isTold && Boolean(found?.tellable)
      const regrades = found && again.isAgain ? { isTold } : undefined
      const done = await publishDraft(slug, draft, { ...(regrades && { regrades }), note })
      await revalidate()
      setNote('')
      setJustNow(done)
    } catch (error) {
      const isOther = [409, 422].includes(statusOf(error) ?? 0)
      if (isOther) await revalidate()
      setProblem(isOther ? text.changedElsewhere : text.failed)
    }
    setIsPublishing(false)
  }

  // Somebody else can have gone on while it was being published.
  if (published && changes && (changes.length === 0 || isJustNow))
    return (
      <div>
        <Problem problem={problem && !isJustNow ? text.nothingNew.elsewhere : undefined} />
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
              : stopped
                ? text.done[stopped.isForGood ? 'stopped' : 'suspended']
                : state === 'scheduled'
                  ? `${termOf(managed)} ${text.done.scheduled}`
                  : text.done[state === 'open' || state === 'delivered' ? state : 'closed']}
          </p>
          {isJustNow && justNow.regraded && <RegradedNote {...justNow.regraded} />}
          {changes.length > 0 && <p className="page__text">{text.done.more(changes.length)}</p>}
          <ShareAddress />
          <div className="receipt__actions">
            {state === 'delivered' && canEdit(role) && (
              <Link className="button button--primary" to={`/manage/${slug}/deliver`}>
                {messages.deliveries.add}
              </Link>
            )}
            {changes.length > 0 && (
              <button type="button" className="button" onClick={() => setJustNow(undefined)}>
                {text.done.seeMore}
              </button>
            )}
            {(state === 'open' || state === 'delivered') && (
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
          : text.firstTime(`${location.host}/${slug}`, whoOf(managed))}
      </p>
      <Problem problem={problem} />
      <StillEditing slug={slug} form={form} people={people} />
      {found && keyChanges.length > 0 && (
        <Regrading changes={keyChanges} found={found} {...again} onChange={setAgain} />
      )}
      <Secrets slug={slug} form={form} />
      <OfData form={form} />
      <OfScore slug={slug} form={form} />
      <ToFill slug={slug} form={form} />
      {changes && <Changes changes={changes} submissions={submissions} isRegrading={Boolean(found)} />}
      <HalfTranslated slug={slug} form={form} />
      {published && (
        <div className="block block--short publish__about">
          <TextProperty id="version-note" {...messages.versions.note} value={note} onChange={setNote} />
        </div>
      )}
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

/** What has happened to what had already been answered. */
function RegradedNote({ told, ...found }: NonNullable<PublishedVersion['regraded']>) {
  const { slug } = useManagedForm()
  const { up, down, settled } = found
  return (
    <p className="page__text">
      {text.regrading.done(found, told)}{' '}
      {up.total + down.total + settled > 0 && (
        <Link to={`/manage/${slug}?pile=changed`}>{text.regrading.see}</Link>
      )}
    </p>
  )
}

const Problem = ({ problem }: { problem: string | undefined }) => (
  <div role="alert">{problem && <p className="notice notice--problem">{problem}</p>}</div>
)

const Mistakes = ({ slug, mistakes }: { slug: string; mistakes: ToCorrect[] }) => (
  <div className="block block--short">
    <ToCorrectList slug={slug} all={mistakes} />
  </div>
)

const ToCorrectList = ({ slug, all }: { slug: string; all: ToCorrect[] }) => (
  <ul className="form-list">
    {all.map(({ what, where, part = '', field = '' }) => (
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
)

/** In a questionnaire, what is worth a look. It can be published like that. */
function OfScore({ slug, form }: { slug: string; form: Form }) {
  const doubts = doubtsOfScore(form)
  if (doubts.length === 0) return null
  return (
    <section className="block block--short" aria-labelledby="score">
      <h3 className="block__title" id="score">
        {text.score.title(doubts.length)}
      </h3>
      <ToCorrectList slug={slug} all={doubts} />
    </section>
  )
}

/** Most of the times who writes it has not thought about it. It can be published: a word is not enough to know what it asks for. */
function Secrets({ slug, form }: { slug: string; form: Form }) {
  const asked = secretsAskedIn(form)
  if (asked.length === 0) return null
  return (
    <section className="block block--short" aria-labelledby="secrets">
      <h3 className="block__title" id="secrets">
        {text.secrets.title}
      </h3>
      <ul className="form-list">
        {asked.map(({ label, where, part }) => (
          <li key={part} className="form-list__item">
            <Link className="form-list__link" to={{ pathname: `/manage/${slug}/edit`, hash: part }}>
              {label}
            </Link>
            <p className="form-list__summary">{where}</p>
          </li>
        ))}
      </ul>
      <p className="publish__note">{text.secrets.detail}</p>
    </section>
  )
}

/** Who answers has the right to know it. It can be published without it: only its person knows what is asked for. */
function OfData({ form }: { form: Form }) {
  const { slug, needsAccount, isAnonymous, isDelivered } = useManagedForm()
  const lacks = notSaidOf(form)
  const asked = [
    ...(needsAccount && !isAnonymous ? [text.ofData.account] : []),
    ...personalIn(form).map((label) => `«${label}»`),
  ]
  // It is said to who is going to answer, and nobody does.
  if (!lacks || asked.length === 0 || isDelivered) return null
  const field = `form-${lacks === 'retention' ? 'retention' : 'purpose'}`
  return (
    <section className="block block--short" aria-labelledby="of-data">
      <h3 className="block__title" id="of-data">
        {text.ofData.title}
      </h3>
      <div className="publish__part">
        <p>{text.ofData.detail(asked.slice(0, 3), Math.max(asked.length - 3, 0), lacks)}</p>
        <p>
          <Link to={`/manage/${slug}/edit`} state={{ field }}>
            {text.ofData.say}
          </Link>
        </p>
      </div>
    </section>
  )
}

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

/** What they do from now on is not published. */
function StillEditing({ slug, form, people }: { slug: string; form: Form; people: OtherEditor[] }) {
  const editing = people.filter(({ isIdle }) => !isIdle)
  if (editing.length === 0) return null
  const [first] = editing
  const found = editing.length === 1 && first!.place ? findPart(form, first!.place) : undefined
  return (
    <div className="notice notice--changed">
      <p>
        {text.stillEditing(
          editing.map(({ name }) => name),
          found && nameOf(found),
        )}
      </p>
      <Link className="link-button" to={`/manage/${slug}/edit`}>
        {text.goToEditor}
      </Link>
    </div>
  )
}

interface ChangesProps {
  changes: SignedChange[]
  submissions: number
  isRegrading: boolean
}
const Changes = ({ changes, submissions, isRegrading }: ChangesProps) => (
  <section className="block block--short" aria-labelledby="changes">
    <h3 className="block__title" id="changes">
      {text.changes.title}
    </h3>
    <ChangeList changes={changes} />
    {submissions > 0 && (
      <p className="publish__note">
        {isRegrading ? text.changes.saidIsKept : text.changes.kept(submissions)}
      </p>
    )}
  </section>
)

/** Who can answer, as it is chosen in its settings. */
const whoOf = ({
  isDelivered,
  needsAccount,
  isLimited,
}: Pick<ManagedForm, 'isDelivered' | 'needsAccount' | 'isLimited'>) =>
  isDelivered ? 'nobody' : !needsAccount ? 'anyone' : isLimited ? 'list' : 'account'

/** What is decided in another page, and matters to who is going to publish it. */
function Answering({ form }: { form: Form }) {
  const managed = useManagedForm()
  const { slug, state, allowed, isAnonymous, isOnce, isListed, isDelivered, notified } = managed
  const term = state !== 'closed' && !isDelivered && termOf(managed)
  const who = whoOf(managed)
  const isByPerson = scoredIn(form).some((question) => correctorOf(question) !== 'itself')
  const isPublishing = form.quiz && managed.told !== 'nothing' && (managed.isToldLater || isByPerson)
  const reads = isPublishing ? readsWithoutName(managed, emailQuestionOf(form)?.label) : undefined
  const { answering } = text
  return (
    <section className="block block--short" aria-labelledby="answering">
      <h3 className="block__title" id="answering">
        {answering.title}
      </h3>
      <div className="publish__part">
        {state !== 'draft' && <FormState state={state} />}
        <ul className="publish__settings">
          <li>
            {who === 'anyone' || who === 'nobody' ? answering[who] : answering[who](isAnonymous, isOnce)}
          </li>
          {who === 'list' && allowed === 0 && <li>{answering.emptyList}</li>}
          {term && <li>{term}</li>}
          {form.quiz && <li>{answering.quiz(totalOf(scoredIn(form)))}</li>}
          {form.quiz && <li>{answering.told(managed.told, managed.isToldLater)}</li>}
          {reads && !reads.canRead && <li>{reads.says}</li>}
          {form.quiz && !isDelivered && isToPractise(managed) && <li>{answering.practice}</li>}
          {form.request && !isDelivered && <li>{answering.request(knowsWho(managed))}</li>}
          {!isDelivered && <li>{isListed ? answering.listed : answering.notListed}</li>}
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

/** The way to the ones that there have been. */
function Versions({ version, publishedAt }: PublishedDraft) {
  const { slug } = useManagedForm()
  return (
    <section className="block block--short" aria-labelledby="versions">
      <h3 className="block__title" id="versions">
        {messages.versions.title}
      </h3>
      <div className="publish__part">
        <p>{messages.versions.published(version, atTime(new Date(publishedAt)))}</p>
        <Link className="button" to={`/manage/${slug}/versions`}>
          <Icon name="clock" />
          {messages.versions.seeAll}
        </Link>
      </div>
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
