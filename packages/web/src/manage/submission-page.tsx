import { canEdit, type ManagedSubmission } from '@kaduforms/api'
import { type Answers, languageName } from '@kaduforms/core'
import { useEffect } from 'react'
import { Link, useLoaderData, useSearchParams } from 'react-router'
import { filesReceived } from '../api.ts'
import { LetterList } from '../letter/letter-list.tsx'
import { messages } from '../messages.ts'
import { AnswerPages } from '../pages/answer-list.tsx'
import { LinkedTo } from '../pages/linked-to.tsx'
import { Icon, useInstallation, useInstitution } from '../pages/parts.tsx'
import { duration, longDate } from '../when.ts'
import { Correcting } from './correcting.tsx'
import { Conversation } from './conversation.tsx'
import { useManagedForm } from './form-layout.tsx'
import { Joining, Others } from './joining.tsx'
import { rememberSeen } from './last-seen.ts'
import { MoveButton } from './move-button.tsx'
import { JustDone } from './notice-line.tsx'
import { Notes } from './notes.tsx'
import { RemoveSubmission } from './remove-submission.tsx'
import { Reviewing } from './reviewing.tsx'
import { ReceivedEmail } from './received-email.tsx'
import { useIsHeld } from './stopped.tsx'
import { Told } from './told.tsx'
import { Unit } from './unit.tsx'
import { readView, writeView } from './view.ts'

const text = messages.submission
const secondsBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 1000

/** One submission, with the questions of the version that was answered. */
export function SubmissionPage() {
  const institution = useInstitution()
  const { slug, title, role, state, isDelivered } = useManagedForm()
  const { keepsSubmissions } = useInstallation()
  const isHeld = useIsHeld()
  const submission = useLoaderData<ManagedSubmission>()
  const {
    number,
    submittedAt,
    startedAt,
    changedAt,
    isTimeOver,
    versionBefore,
    person,
    deliveredTo,
    sender,
    email,
    notice,
    language,
    form,
    answers,
    letters,
    place,
  } = submission
  const others = submission.request?.others ?? []
  const view = readView(useSearchParams()[0])
  useEffect(() => rememberSeen(number), [number])
  const addressOf = (other: string) =>
    `/manage/${slug}/submissions/${other}${writeView({ ...view, page: 1 })}`
  const table = `/manage/${slug}${writeView({ ...view, page: place?.page ?? 1 })}`
  return (
    <main className="page page--form">
      <title>{`${text.title(number)} · ${title} · ${institution}`}</title>
      <Link className="back" to={table}>
        <Icon name="back" />
        {view.search ? text.backToSearch(view.search) : text.back}
      </Link>
      <JustDone key={`done-${number}`} />
      <div className="submission-head">
        <h2 aria-live="polite">{number}</h2>
        <p>
          <time dateTime={submittedAt}>{longDate(new Date(submittedAt))}</time>
          {startedAt && ` · ${text.took(duration(secondsBetween(startedAt, submittedAt)))}`}
          {changedAt && (
            <>
              {' · '}
              <time dateTime={changedAt}>{messages.own.changedAt(longDate(new Date(changedAt)))}</time>
            </>
          )}
        </p>
        {deliveredTo && !submission.request && state === 'delivered' && canEdit(role) && (
          <Link className="button" to={`/manage/${slug}/submissions/${number}/edit`}>
            <Icon name="pencil" />
            <span className="button__text">{messages.deliveries.one.short}</span>
          </Link>
        )}
        <button type="button" className="button" onClick={() => print()}>
          <Icon name="print" />
          <span className="button__text">{text.print}</span>
        </button>
        {role === 'owner' && !keepsSubmissions && !isHeld && (
          <RemoveSubmission key={number} number={number} hasPerson={Boolean(person)} next={table} />
        )}
        {place && place.found > 1 && (
          <nav className="submission-head__move" aria-label={text.others}>
            <p>{text.place(place.position, place.found)}</p>
            <MoveButton to={place.previous && addressOf(place.previous)} direction="previous" />
            <MoveButton to={place.next && addressOf(place.next)} direction="next" />
          </nav>
        )}
      </div>
      {(person ?? deliveredTo) && (
        <p className="submission-who">
          {deliveredTo ? messages.deliveries.to : text.by} <strong>{person?.name ?? deliveredTo}</strong>
          {person?.email && ` · ${deliveredTo ?? person.email}`}
          {!person && ` · ${messages.deliveries.neverCame}`}
        </p>
      )}
      {sender && (
        <p className="submission-who">
          {text.by} <strong>{sender.name ?? sender.email}</strong>
          {sender.name && ` · ${sender.email}`} · {messages.byEmail.unchecked}
        </p>
      )}
      {others.length > 0 && <Others others={others} person={person?.email ?? deliveredTo ?? sender?.email} />}
      <LinkedTo
        {...submission}
        text={text.linked}
        addressOf={(linked) => linked.slug && `/manage/${linked.slug}/submissions/${linked.number}`}
      />
      {deliveredTo && <Told key={`told-${number}`} number={number} notice={notice} />}
      {language && <p className="submission-who">{text.answeredIn(languageName(language))}</p>}
      {versionBefore !== undefined && (
        <p className="submission-who">
          {text.versionBefore(versionBefore)}{' '}
          {canEdit(role) && !isDelivered && (
            <Link to={`/manage/${slug}/versions/${versionBefore}`}>{text.seeVersion}</Link>
          )}
        </p>
      )}
      {isTimeOver && <p className="submission-who">{text.isTimeOver}</p>}
      {letters.length > 0 && (
        <section className="block block--fit letters" aria-labelledby="letters">
          <h3 className="block__title" id="letters">
            {text.letters.title}
          </h3>
          <LetterList
            letters={letters}
            address={`/manage/${slug}/submissions/${number}`}
            about={({ isDraft, isOnlyForTeam }) =>
              isOnlyForTeam ? text.letters.onlyForTeam.short : isDraft ? text.letters.draft.short : undefined
            }
          />
        </section>
      )}
      {email && (
        <ReceivedEmail
          key={`email-${number}`}
          email={email}
          answers={answers as Answers}
          filesAt={filesReceived(slug, number)}
        >
          {submission.request?.canJoin && <Joining number={number} others={others} />}
        </ReceivedEmail>
      )}
      {submission.request && (
        <Conversation key={`messages-${number}`} {...submission} request={submission.request} />
      )}
      <Notes key={`notes-${number}`} number={number} notes={submission.notes} />
      {submission.marks && !submission.request ? (
        <Correcting key={number} submission={submission} addressOf={addressOf}>
          <Unit submission={submission} />
        </Correcting>
      ) : submission.request ? (
        <Reviewing
          key={number}
          submission={submission}
          request={submission.request}
          addressOf={addressOf}
          table={table}
        />
      ) : (
        <>
          <AnswerPages
            form={form}
            answers={answers as Answers}
            submittedAt={submittedAt}
            filesAt={filesReceived(slug, number)}
          />
          <Unit key={number} submission={submission} />
        </>
      )}
    </main>
  )
}
