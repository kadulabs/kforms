import type {
  PublishedForm,
  RefusedForm,
  Respondent,
  RunningAttempt,
  SentAttempt,
  TimedForm,
} from '@kaduforms/api'
import {
  dayIn,
  type Form,
  isBranched,
  type OfferedScore,
  onDay,
  type Page,
  questionsOf,
  routeOf,
  shuffled,
} from '@kaduforms/core'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  Link,
  Navigate,
  useLoaderData,
  useLocation,
  useNavigate,
  useRevalidator,
  useSearchParams,
} from 'react-router'
import { InLanguage, useLang, useTranslated, useWords } from '../words/reading-in.tsx'
import { es } from '../words/es.ts'
import { languageToSend } from '../words/choice.ts'
import type { Words } from '../words/words.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { type Refusal, saveAttempt, startAttempt } from '../api.ts'
import { atTime } from '../when.ts'
import { AsWho } from './as-who.tsx'
import { goOn } from './attempt.ts'
import { ChangeNote, LeaveAsItWas } from './change-note.tsx'
import { Explain, ToCorrect } from './correction.tsx'
import { AskDoubt, useDoubtsState, WithDoubts } from './doubts.tsx'
import type { Draft } from './draft.ts'
import { FileSender, useSender } from './files.tsx'
import { useWhatIsWritten } from './being-written.ts'
import {
  arrived,
  asTrial,
  type Filling,
  forReal,
  inAttempt,
  type OpenedChange,
  toChange,
  type Trial,
} from './filling.ts'
import { FormCover, FormFrame } from './form-frame.tsx'
import { useIsInside } from './inside.tsx'
import { attempts, invitationCodes } from './kept.ts'
import { PageStep } from './page-step.tsx'
import { usePractice } from './practice.tsx'
import { type Before, onAnotherLink, prefilled } from './prefilled.ts'
import { RefusedPage } from './refused-page.tsx'
import { ReviewStep } from './review-step.tsx'
import type { Sending, SendProblem } from './send-button.tsx'
import { StartPage, type StartProblem } from './start-page.tsx'
import { type Going, stepOf, type Way, wayOf } from './steps.ts'
import { SavedThere, TimeLeft, useClock } from './time-left.tsx'
import { TimeOver } from './time-over.tsx'
import { isPending, keptIn, withFile, withoutFiles, withUploads } from './uploads.ts'
import { useToday } from './use-today.ts'
import { toValues, type Written } from './written.ts'

/** With only one page, its title is usually blank. */
export const titleOf = (page: Page, { fill }: Pick<Words, 'fill'> = es) => page.title.trim() || fill.questions

const totalOf = (form: Form, { fill }: Words) => {
  const total = questionsOf(form.pages).length
  return isBranched(form) ? fill.atMost(total) : fill.total(total)
}

/** What there is in the address of a form, for who opens it. */
export interface Opened {
  form: PublishedForm | TimedForm | RefusedForm
  /** The one of its first page, that is another one inside the page of another web. */
  address: string
  /** Where this browser keeps what its person writes there. */
  place: string
  /** With a time limit, the one that it has begun. */
  attempt?: RunningAttempt | SentAttempt | undefined
}

/** A form, from the first page to the review. */
export function FormPage() {
  const opened = useLoaderData<Opened>()
  const { slug } = opened.form
  useEffect(() => onAnotherLink(slug, () => location.reload()), [slug])
  return (
    <InLanguage form={formOf(opened)}>
      <Answering {...opened} />
    </InLanguage>
  )
}

/** The one that is seen, with all its languages. */
export const formOf = ({ form, attempt }: Opened) => attempt?.form ?? ('version' in form ? form.form : form)

function Answering({ form: found, address, place, attempt }: Opened) {
  /** Who has just pressed the button of the page before goes on from its first line. */
  const [hasBegun, setHasBegun] = useState(false)
  if (attempt && 'receipt' in attempt) return <SentMeanwhile sent={attempt} address={address} place={place} />
  if (attempt)
    return (
      <AttemptPage key={attempt.id} attempt={attempt} address={address} place={place} takesFocus={hasBegun} />
    )
  if ('reason' in found) return <RefusedPage form={found} />
  if ('minutes' in found)
    return <BeforeAttempt form={found} place={place} onBegin={() => setHasBegun(true)} />
  const { slug, version, form, score, respondent, closesAt } = found
  const filling = forReal(found, { address, place })
  return (
    <Fill
      key={slug}
      form={form}
      version={version}
      closesAt={closesAt}
      score={score}
      respondent={respondent}
      filling={filling}
    />
  )
}

function BeforeAttempt({ form, place, onBegin }: { form: TimedForm; place: string; onBegin: () => void }) {
  const { revalidate } = useRevalidator()
  const invitation = invitationCodes.find(form.slug)
  const start = async (): Promise<StartProblem | undefined> => {
    const result = await startAttempt(form.slug, {
      isAnonymous: form.respondent?.isAnonymous,
      language: languageToSend(form),
      invitation,
    }).catch(() => undefined)
    if (!result) return 'failed'
    if ('status' in result) {
      if (result.status === 429) return 'too-many'
      if (result.status >= 500) return 'failed'
      // The page has changed since it was opened. If it still can be begun, what it says has to be read again.
      await revalidate()
      return 'changed'
    }
    attempts.keep(place, result.id)
    // It was being answered before there was a time limit, or its link brings something.
    const before = prefilled(form.slug, place, result)
    const { written } = before.read()
    if (Object.keys(written).length > 0) {
      await saveAttempt(result.id, {
        answers: toValues(result.form, written),
        language: languageToSend(result.form),
      }).catch(() => undefined)
    }
    before.clear()
    onBegin()
    await revalidate()
    return undefined
  }
  return <StartPage form={form} isInvited={invitation !== undefined} onStart={start} />
}

interface AttemptPageProps {
  attempt: RunningAttempt
  address: string
  place: string
  takesFocus: boolean
}

/** The same form, while its time runs. */
function AttemptPage({ attempt, address, place, takesFocus }: AttemptPageProps) {
  const { form, version, score, respondent } = attempt
  const [filling] = useState(() => inAttempt(attempt, { address, place }, goOn(attempt)))
  return (
    <Fill
      form={form}
      version={version}
      closesAt={undefined}
      score={score}
      respondent={respondent}
      filling={filling}
      takesFocus={takesFocus}
    />
  )
}

/** The time was over while its person was not here. It is told once. */
function SentMeanwhile({
  sent: { form, answers, receipt },
  address,
  place,
}: {
  sent: SentAttempt
  address: string
  place: string
}) {
  const navigate = useNavigate()
  useEffect(() => {
    attempts.forget(place)
    const { to, state } = arrived(address, form, answers, receipt)
    void navigate(to, { replace: true, state })
  }, [address, form, answers, receipt, place, navigate])
  return null
}

/** The same, to change what was sent. */
export function ChangePage() {
  const found = useLoaderData<OpenedChange>()
  const { number, form, version, closesAt, score, language } = found
  const { timeZone } = useInstallation()
  return (
    <InLanguage form={form} before={language}>
      <Fill
        key={number}
        form={form}
        version={version}
        closesAt={closesAt}
        score={score}
        filling={toChange(found, timeZone)}
      />
    </InLanguage>
  )
}

/** The same, with what its owner is writing. It goes inside another page. */
export function TrialPage() {
  const loaded = useLoaderData<Trial>()
  const trial = useWhatIsWritten(loaded)
  return (
    <InLanguage form={trial.form} isTrial>
      <Trying {...trial} />
    </InLanguage>
  )
}

function Trying(trial: Trial) {
  const { form, score, respondent, closesAt, timed } = trial
  const [filling, setFilling] = useState(() => (timed ? undefined : asTrial(trial)))
  if (!filling)
    return (
      <StartPage
        form={timed!}
        isTrial
        onStart={async () => {
          setFilling(asTrial(trial))
          return undefined
        }}
      />
    )
  return (
    <Fill
      form={form}
      version={1}
      closesAt={timed ? undefined : closesAt}
      score={score}
      respondent={respondent}
      filling={filling}
      takesFocus={Boolean(timed)}
    />
  )
}

interface FillProps {
  form: Form
  version: number
  closesAt: string | undefined
  score: OfferedScore | undefined
  /** Who answers, if the form asks for the account. */
  respondent?: Respondent | undefined
  filling: Filling
  /** When it takes the place of another page. */
  takesFocus?: boolean
}

function Fill({
  form: untranslated,
  version,
  closesAt,
  score,
  respondent,
  filling,
  takesFocus = false,
}: FillProps) {
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const isInside = useIsInside()
  const words = useWords()
  const { fill: text, review } = words
  const langOf = useLang()
  const definition = useTranslated(untranslated)
  const [seed] = useState(filling.seed)
  const { timeZone } = useInstallation()
  const today = useToday(timeZone)
  // To change what was sent, the day is the one when it was sent.
  const day = filling.change ? dayIn(timeZone, new Date(filling.change.submittedAt)) : today
  const whole = useMemo(() => onDay(shuffled(definition, seed), day), [definition, seed, day])
  const [draft, setDraft] = useState(filling.read)
  // It changes when all is erased, to start with new fields.
  const [round, setRound] = useState(0)
  const [isErased, setIsErased] = useState(false)
  const [params] = useSearchParams()
  const [sending, setSending] = useState<Sending>({ isSending: false })
  const [isTimeOver, setIsTimeOver] = useState(false)
  const [message, setMessage] = useState('')

  const { written, savedAt, isUntouched } = draft
  const { change, clock, given = {} } = filling
  const isCopy = filling.isCopy === true && !isErased
  const before = isErased ? undefined : filling.before
  const correction = change?.correction
  const time = useClock(clock)
  // A file arrives when it arrives, and by then something else can have been written.
  const last = useRef(draft)
  const keep = (next: Draft) => {
    last.current = next
    setDraft(next)
  }
  const sender = useSender(filling, (question, file, order) =>
    keep(filling.save(withFile(last.current.written, question, file, order))),
  )
  const { uploads } = useSyncExternalStore(sender.watch, sender.read)
  const seen = withUploads(whole, written, uploads)
  const way = wayOf(whole, seen)
  const { form } = way
  const waitsFor = uploads.filter(
    (each) => isPending(each) && questionsOf(form.pages).some(({ id }) => id === each.question),
  ).length
  const asked = params.get('step')
  const step = stepOf(asked, way.furthest)
  const isReview = step > form.pages.length
  const page = form.pages[step - 1]
  const title = page ? titleOf(page, words) : review.title
  const hasTitle = page?.title.trim() !== ''
  // What is already being answered, or was already sent, is not begun again.
  const isAtCover = definition.look?.cover === 'page' && asked === null && !change && !clock
  const practice = usePractice(score?.practice, filling.check)
  const doubts = useDoubtsState(filling.asking)
  const heading = useFocusOnChange(isAtCover ? 0 : step, takesFocus)

  // What is being sent does not change in the meantime.
  const write = (next: Written) => {
    if (sending.isSending) return
    keep(filling.save(next))
    // It can be another option, that has places.
    if (sending.problem === 'full') setSending({ isSending: false })
  }
  const send = async () => {
    if (sending.isSending) return
    const answers = toValues(form, withUploads(form, written))
    setSending({ isSending: true })
    // It is saved before: if the answer does not arrive, and the page is closed, the next time it is the same one.
    const key = draft.key ?? crypto.randomUUID()
    keep(filling.save(written, key))
    try {
      const result = await filling.send({ version, key, answers, message: message.trim() })
      if ('to' in result) {
        filling.clear()
        await navigate(result.to, { replace: true, state: result.state })
        return
      }
      const problem = problemOf(result, { isChange: Boolean(change), isInside })
      if (problem === 'files-gone') keep(filling.save(withoutFiles(form, written)))
      // To see what is still left.
      if (problem === 'full') await revalidate()
      setSending({ isSending: false, problem })
    } catch {
      setSending({ isSending: false, problem: 'failed' })
    }
  }
  // What was being sent when it ended can still arrive.
  const end = () => {
    setIsTimeOver(true)
    void send()
  }
  /** What was sent before, and is being changed, stays. */
  const forgetFiles = () => {
    sender.stop()
    for (const { id, until } of Object.values(written).flatMap(keptIn)) if (until) sender.forget(id)
    filling.clear()
  }
  const erase = () => {
    if (!confirm(text.confirmErase)) return
    forgetFiles()
    keep(filling.read())
    practice?.forget()
    setIsErased(true)
    setRound(round + 1)
  }

  // The address says the step where one is, also when it asked for one that cannot be seen yet.
  if (asked !== null && asked !== `${step}`) return <Navigate to={`?step=${step}`} replace />

  if (isAtCover)
    return (
      <FormCover
        form={definition}
        closesAt={closesAt}
        score={score}
        isTrial={filling.isTrial}
        heading={heading}
      >
        <p className="cover__start">
          <Link className="button button--primary" to="?step=1">
            {isUntouched ? text.begin : text.goOn}
            <Icon name="right" />
          </Link>
        </p>
      </FormCover>
    )

  const state = { ...sending, waitsFor }
  const explain = correction && <Explain value={message} onChange={setMessage} />
  return (
    <FormFrame
      form={form}
      part={hasTitle ? title : undefined}
      isTrial={filling.isTrial}
      closesAt={closesAt}
      score={score}
      moment={step > 1 ? 'later' : 'start'}
      progress={
        <>
          {clock && time && !isTimeOver && (
            <TimeLeft minutes={clock.minutes} endsAt={time.endsAt} onOver={end} />
          )}
          {way.hasReview && !form.hideSteps ? (
            <Steps way={way} step={step} route={routeOf(whole, toValues(whole, written), page?.id)} />
          ) : (
            <p className="facts">{totalOf(whole, words)}</p>
          )}
          {!isTimeOver && <SavedThere saving={time?.saving} />}
          {!clock && !isUntouched && !filling.isTrial && <Saved at={savedAt} />}
        </>
      }
    >
      {isTimeOver ? (
        <TimeOver {...sending} onSend={send} />
      ) : (
        <FileSender value={sender}>
          {step === 1 && (
            <AsWho
              respondent={respondent}
              isInvited={filling.isInvited ?? false}
              address={filling.isTrial || clock ? undefined : filling.address}
            />
          )}
          {practice && step === 1 && (
            <p className="as-who">
              <Icon name="quiz" />
              <span>{words.practice.note}</span>
            </p>
          )}
          {change && correction
            ? (step === 1 || isReview) && (
                <ToCorrect
                  correction={correction}
                  whole={whole}
                  way={way}
                  isReview={isReview}
                  written={seen}
                  sent={change.sent}
                />
              )
            : change && (step === 1 || isReview) && <ChangeNote {...change} />}
          {before?.after !== undefined && (step === 1 || isReview) && (
            <p className="as-who">
              <Icon name="link" />
              <span>{text.sentAfter(before.title, before.number)}</span>
            </p>
          )}
          <div className="page__head">
            <h2
              ref={heading}
              tabIndex={-1}
              className={hasTitle ? undefined : 'visually-hidden'}
              lang={langOf(page?.title)}
            >
              {title}
            </h2>
            <p className="page__note">
              {isReview ? (
                correction ? (
                  words.change.correction.reviewNote
                ) : (
                  review[change ? 'changeNote' : 'note']
                )
              ) : (
                <>
                  {text.requiredNoteStart} <span className="question__required">*</span> {text.requiredNote}
                </>
              )}
            </p>
          </div>
          {page && !(filling.isCopy && isErased) && (
            <PrefilledNote page={page} given={given} isCopy={isCopy} before={before} />
          )}
          {page ? (
            <WithDoubts state={doubts}>
              <PageStep
                key={`${round}-${page.id}`}
                whole={whole}
                way={way}
                page={page}
                step={step}
                written={written}
                seen={seen}
                onWrite={write}
                practice={practice}
                asked={correction?.asked}
                beforeSending={explain}
                sending={state}
                onSend={() => waitsFor === 0 && void send()}
              />
              <AskDoubt
                state={doubts}
                page={page}
                isOnly={whole.pages.length === 1}
                values={toValues(form, seen)}
              />
            </WithDoubts>
          ) : (
            <ReviewStep
              form={form}
              isShort={form.pages.at(-1)?.id !== whole.pages.at(-1)?.id}
              written={seen}
              beforeSending={explain}
              sending={state}
              onSend={() => waitsFor === 0 && void send()}
            />
          )}
          {change ? (
            <LeaveAsItWas page={change.page} isUntouched={isUntouched} onLeave={forgetFiles} />
          ) : (
            (isCopy || !isUntouched) && (
              <button type="button" className="link-button erase" onClick={erase}>
                {text.erase}
              </button>
            )
          )}
        </FileSender>
      )}
    </FormFrame>
  )
}

interface PrefilledNoteProps {
  page: Page
  given: Written
  isCopy: boolean
  before: Before | undefined
}

/** Who answers has to look at it: somebody else has written it, or it is from another day. */
function PrefilledNote({ page, given, isCopy, before }: PrefilledNoteProps) {
  const { fill: text } = useWords()
  const total = questionsOf([page]).filter(({ id }) => Object.hasOwn(given, id)).length
  if (total === 0) return null
  return (
    <p className="as-who">
      <Icon name={isCopy ? 'copy' : 'link'} />
      <span>
        {isCopy && before
          ? text.brought(total, before.title)
          : (isCopy ? text.copied : text.prefilled)(total)}
      </span>
    </p>
  )
}

interface StepsProps {
  way: Way
  step: number
  /** The pages, with a blank where it is not known yet. */
  route: (string | undefined)[]
}

function Steps({ way: { form, last, furthest }, step, route }: StepsProps) {
  const words = useWords()
  const { fill: text } = words
  const langOf = useLang()
  const steps = [
    ...route.map((id) => {
      const index = form.pages.findIndex((page) => page.id === id)
      return index < 0 ? undefined : { name: titleOf(form.pages[index]!, words), number: index + 1 }
    }),
    { name: words.review.title, number: last },
  ]
  return (
    <nav className="steps" aria-label={text.steps}>
      <p className="steps__count">
        {steps.includes(undefined) ? text.stepSoFar(step) : text.step(step, last)}
      </p>
      <ol className="steps__list">
        {steps.map((each, index) => {
          if (!each)
            return (
              // It is not one of the pages, and it is always the same.
              // oxlint-disable-next-line react/no-array-index-key
              <li key={`unknown-${index}`} className="step step--unknown">
                <span>
                  <span className="step__mark" />
                  <span className="step__name">{text.unknownStep}</span>
                </span>
              </li>
            )
          const { name, number } = each
          const isDone = number < furthest && number !== step
          const inside = (
            <>
              <span className="step__mark">{isDone && <Icon name="check" />}</span>
              <span className="step__name">
                <span lang={number === last ? undefined : langOf(name)}>{name}</span>
                {isDone && <span className="visually-hidden"> ({text.done})</span>}
              </span>
            </>
          )
          return (
            <li
              key={number}
              className={`step${isDone ? ' step--done' : ''}`}
              aria-current={number === step ? 'step' : undefined}
            >
              {number <= furthest && number !== step ? (
                <Link to={`?step=${number}`}>{inside}</Link>
              ) : (
                <span>{inside}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** In a narrow window, only if it is saved or not is seen. */
function Saved({ at }: { at: Date | undefined }) {
  const words = useWords()
  const { fill: text } = words
  return (
    <p className="saved">
      <Icon name={at ? 'saved' : 'alert'} />
      <span>
        {at ? text.saved : text.notSaved}
        <span className="saved__detail">
          {' '}
          {at ? text.savedDetail(atTime(at, words)) : text.notSavedDetail}
        </span>
      </span>
    </p>
  )
}

/** Without it, who does not see the page would not know that it has changed. The first time, it is the browser that says it. */
function useFocusOnChange(step: number, takesFocus: boolean) {
  const heading = useRef<HTMLHeadingElement>(null)
  const last = useRef(takesFocus ? undefined : step)
  // Who comes to one of its questions is already there.
  const isToQuestion = Boolean((useLocation().state as Going | null)?.question)
  useEffect(() => {
    if (last.current !== step && !isToQuestion) heading.current?.focus({ preventScroll: true })
    last.current = step
  }, [step, isToQuestion])
  return heading
}

/** From what the server has answered. */
function problemOf(
  { status, error }: Refusal,
  { isChange, isInside }: { isChange: boolean; isInside: boolean },
): SendProblem {
  // Inside another web nobody can sign in. If it is loaded again, it says so.
  if (status === 401) return isInside ? 'refused' : 'signed-out'
  if (status === 429) return 'too-many'
  if (isChange && (status === 410 || error === 'not_changeable')) return 'not-changed'
  if (error === 'suspended') return 'suspended'
  if (status === 410) return 'closed'
  if (error === 'not_allowed') return 'not-allowed'
  if (error === 'already_answered') return 'already-answered'
  if (error === 'conditions_changed') return 'conditions-changed'
  if (error === 'not_started') return 'now-timed'
  if (error === 'files_gone') return 'files-gone'
  if (error === 'full') return 'full'
  if (error === 'nothing_changed') return 'nothing-changed'
  return status < 500 ? 'refused' : 'failed'
}
