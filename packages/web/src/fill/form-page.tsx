import type {
  ChangeableForm,
  PublishedForm,
  RefusedForm,
  Respondent,
  RunningAttempt,
  SentAttempt,
  TimedForm,
} from '@kforms/api'
import { type Form, type Page, questionsOf, shuffled, withNumbers } from '@kforms/core'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Link,
  Navigate,
  useLoaderData,
  useNavigate,
  useParams,
  useRevalidator,
  useSearchParams,
} from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { type Refusal, saveAttempt, startAttempt } from '../api.ts'
import { atTime } from '../when.ts'
import { AsWho } from './as-who.tsx'
import { goOn } from './attempt.ts'
import { ChangeNote, LeaveAsItWas } from './change-note.tsx'
import { clearDraft, readDraft } from './draft.ts'
import { arrived, asTrial, type Filling, forReal, inAttempt, toChange, type Trial } from './filling.ts'
import { FormCard } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'
import { attempts } from './kept.ts'
import { PageStep } from './page-step.tsx'
import { RefusedPage } from './refused-page.tsx'
import { ReviewStep } from './review-step.tsx'
import type { Sending, SendProblem } from './send-button.tsx'
import { StartPage, type StartProblem } from './start-page.tsx'
import { furthestStep, hasReview, lastStep, stepOf } from './steps.ts'
import { SavedThere, TimeLeft, useClock } from './time-left.tsx'
import { TimeOver } from './time-over.tsx'
import { toValues, type Written } from './written.ts'

const text = messages.fill

/** With only one page, its title is usually blank. */
export const titleOf = (page: Page) => page.title.trim() || text.questions

/** What there is in the address of a form, for who opens it. */
export interface Opened {
  form: PublishedForm | TimedForm | RefusedForm
  /** Where this browser keeps what its person writes there. */
  place: string
  /** With a time limit, the one that it has begun. */
  attempt?: RunningAttempt | SentAttempt | undefined
}

/** A form, from the first page to the review. */
export function FormPage() {
  const { form: found, place, attempt } = useLoaderData<Opened>()
  /** Who has just pressed the button of the page before goes on from its first line. */
  const [hasBegun, setHasBegun] = useState(false)
  if (attempt && 'receipt' in attempt) return <SentMeanwhile sent={attempt} place={place} />
  if (attempt) return <AttemptPage key={attempt.id} attempt={attempt} place={place} takesFocus={hasBegun} />
  if ('reason' in found) return <RefusedPage form={found} />
  if ('minutes' in found)
    return <BeforeAttempt form={found} place={place} onBegin={() => setHasBegun(true)} />
  const { slug, version, form, respondent, closesAt } = found
  const filling = forReal(slug, form, respondent)
  return (
    <Fill
      key={slug}
      form={form}
      version={version}
      closesAt={closesAt}
      respondent={respondent}
      filling={filling}
    />
  )
}

function BeforeAttempt({ form, place, onBegin }: { form: TimedForm; place: string; onBegin: () => void }) {
  const { revalidate } = useRevalidator()
  const start = async (): Promise<StartProblem | undefined> => {
    const result = await startAttempt(form.slug, form.respondent?.isAnonymous).catch(() => undefined)
    if (!result) return 'failed'
    if ('status' in result) {
      if (result.status === 429) return 'too-many'
      if (result.status >= 500) return 'failed'
      // The page has changed since it was opened. If it still can be begun, what it says has to be read again.
      await revalidate()
      return 'changed'
    }
    attempts.keep(place, result.id)
    // It was being answered before there was a time limit.
    const { written, isUntouched } = readDraft(place)
    if (!isUntouched) {
      await saveAttempt(result.id, toValues(result.form, written)).catch(() => undefined)
      clearDraft(place)
    }
    onBegin()
    await revalidate()
    return undefined
  }
  return <StartPage form={form} onStart={start} />
}

interface AttemptPageProps {
  attempt: RunningAttempt
  place: string
  takesFocus: boolean
}

/** The same form, while its time runs. */
function AttemptPage({ attempt, place, takesFocus }: AttemptPageProps) {
  const { form, version, respondent } = attempt
  const [filling] = useState(() => inAttempt(attempt, place, goOn(attempt)))
  return (
    <Fill
      form={form}
      version={version}
      closesAt={undefined}
      respondent={respondent}
      filling={filling}
      takesFocus={takesFocus}
    />
  )
}

/** The time was over while its person was not here. It is told once. */
function SentMeanwhile({
  sent: { slug, form, answers, receipt },
  place,
}: {
  sent: SentAttempt
  place: string
}) {
  const navigate = useNavigate()
  useEffect(() => {
    attempts.forget(place)
    const { to, state } = arrived(`/${slug}`, form, answers, receipt)
    void navigate(to, { replace: true, state })
  }, [slug, form, answers, receipt, place, navigate])
  return null
}

/** The same, to change what was sent. */
export function ChangePage() {
  const found = useLoaderData<ChangeableForm>()
  const { number, form, version, closesAt } = found
  return <Fill key={number} form={form} version={version} closesAt={closesAt} filling={toChange(found)} />
}

/** The same, with what its owner is writing. It goes inside another page. */
export function TrialPage() {
  const trial = useLoaderData<Trial>()
  const { form, respondent, closesAt, timed } = trial
  const slug = useParams().slug!
  const [filling, setFilling] = useState(() => (timed ? undefined : asTrial(slug, trial)))
  if (!filling)
    return (
      <StartPage
        form={timed!}
        isTrial
        onStart={async () => {
          setFilling(asTrial(slug, trial))
          return undefined
        }}
      />
    )
  return (
    <Fill
      form={form}
      version={1}
      closesAt={timed ? undefined : closesAt}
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
  /** Who answers, if the form asks for the account. */
  respondent?: Respondent | undefined
  filling: Filling
  /** When it takes the place of another page. */
  takesFocus?: boolean
}

function Fill({ form: definition, version, closesAt, respondent, filling, takesFocus = false }: FillProps) {
  const navigate = useNavigate()
  const [seed] = useState(filling.seed)
  const form = useMemo(() => withNumbers(shuffled(definition, seed)), [definition, seed])
  const [draft, setDraft] = useState(filling.read)
  // It changes when all is erased, to start with new fields.
  const [round, setRound] = useState(0)
  const [params] = useSearchParams()
  const [sending, setSending] = useState<Sending>({ isSending: false })
  const [isTimeOver, setIsTimeOver] = useState(false)

  const { written, savedAt, isUntouched } = draft
  const { change, clock } = filling
  const time = useClock(clock)
  const furthest = furthestStep(form, written)
  const asked = params.get('step')
  const step = stepOf(asked, furthest)
  const isReview = step > form.pages.length
  const page = form.pages[step - 1]
  const title = page ? titleOf(page) : messages.review.title
  const hasTitle = page?.title.trim() !== ''
  const heading = useFocusOnChange(step, takesFocus)

  // What is being sent does not change in the meantime.
  const write = (next: Written) => {
    if (!sending.isSending) setDraft(filling.save(next))
  }
  const send = async () => {
    if (sending.isSending) return
    setSending({ isSending: true })
    // It is saved before: if the answer does not arrive, and the page is closed, the next time it is the same one.
    const key = draft.key ?? crypto.randomUUID()
    setDraft(filling.save(written, key))
    try {
      const result = await filling.send({ version, key, answers: toValues(form, written) })
      if ('to' in result) {
        filling.clear()
        await navigate(result.to, { replace: true, state: result.state })
      } else setSending({ isSending: false, problem: problemOf(result, Boolean(change)) })
    } catch {
      setSending({ isSending: false, problem: 'failed' })
    }
  }
  // What was being sent when it ended can still arrive.
  const end = () => {
    setIsTimeOver(true)
    void send()
  }
  const erase = () => {
    if (!confirm(text.confirmErase)) return
    filling.clear()
    setDraft(filling.read())
    setRound(round + 1)
  }

  // The address says the step where one is, also when it asked for one that cannot be seen yet.
  if (asked !== null && asked !== `${step}`) return <Navigate to={`?step=${step}`} replace />

  return (
    <FormFrame
      form={form}
      part={hasTitle ? title : undefined}
      isTrial={filling.isTrial}
      side={
        <>
          <div className={`form-intro${step > 1 ? ' form-intro--later' : ''}`}>
            <h1>{form.title}</h1>
            {form.description && <p className="form-intro__about">{form.description}</p>}
            <FormCard form={form} closesAt={closesAt} />
          </div>
          <div className="progress">
            {clock && time && !isTimeOver && (
              <TimeLeft minutes={clock.minutes} endsAt={time.endsAt} onOver={end} />
            )}
            {hasReview(form) && !form.hideSteps ? (
              <Steps form={form} step={step} furthest={furthest} />
            ) : (
              <p className="facts">{text.total(questionsOf(form.pages).length)}</p>
            )}
            {!isTimeOver && <SavedThere saving={time?.saving} />}
            {!clock && !isUntouched && !filling.isTrial && <Saved at={savedAt} />}
          </div>
        </>
      }
    >
      {isTimeOver ? (
        <TimeOver {...sending} onSend={send} />
      ) : (
        <>
          {respondent && step === 1 && (
            <AsWho respondent={respondent} address={filling.isTrial || clock ? undefined : filling.address} />
          )}
          {change && (step === 1 || isReview) && <ChangeNote {...change} />}
          <div className="page__head">
            <h2 ref={heading} tabIndex={-1} className={hasTitle ? undefined : 'visually-hidden'}>
              {title}
            </h2>
            <p className="page__note">
              {isReview ? (
                messages.review[change ? 'changeNote' : 'note']
              ) : (
                <>
                  {text.requiredNoteStart} <span className="question__required">*</span> {text.requiredNote}
                </>
              )}
            </p>
          </div>
          {page ? (
            <PageStep
              key={`${round}-${step}`}
              form={form}
              page={page}
              step={step}
              written={written}
              onWrite={write}
              sending={sending}
              onSend={send}
            />
          ) : (
            <ReviewStep form={form} written={written} sending={sending} onSend={send} />
          )}
          {change ? (
            <LeaveAsItWas number={change.number} isUntouched={isUntouched} onLeave={filling.clear} />
          ) : (
            !isUntouched && (
              <button type="button" className="link-button erase" onClick={erase}>
                {text.erase}
              </button>
            )
          )}
        </>
      )}
    </FormFrame>
  )
}

function Steps({ form, step, furthest }: { form: Form; step: number; furthest: number }) {
  const names = [...form.pages.map((page) => titleOf(page)), messages.review.title]
  return (
    <nav className="steps" aria-label={text.steps}>
      <p className="steps__count">{text.step(step, lastStep(form))}</p>
      <ol className="steps__list">
        {names.map((name, index) => {
          const number = index + 1
          const isDone = number < furthest && number !== step
          const inside = (
            <>
              <span className="step__mark">{isDone && <Icon name="check" />}</span>
              <span className="step__name">
                {name}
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
  return (
    <p className="saved">
      <Icon name={at ? 'saved' : 'alert'} />
      <span>
        {at ? text.saved : text.notSaved}
        <span className="saved__detail"> {at ? text.savedDetail(atTime(at)) : text.notSavedDetail}</span>
      </span>
    </p>
  )
}

/** Without it, who does not see the page would not know that it has changed. The first time, it is the browser that says it. */
function useFocusOnChange(step: number, takesFocus: boolean) {
  const heading = useRef<HTMLHeadingElement>(null)
  const last = useRef(takesFocus ? undefined : step)
  useEffect(() => {
    if (last.current !== step) heading.current?.focus({ preventScroll: true })
    last.current = step
  }, [step])
  return heading
}

/** From what the server has answered. */
function problemOf({ status, error }: Refusal, isChange: boolean): SendProblem {
  if (status === 401) return 'signed-out'
  if (status === 429) return 'too-many'
  if (isChange && (status === 410 || error === 'not_changeable')) return 'not-changed'
  if (status === 410) return 'closed'
  if (error === 'not_allowed') return 'not-allowed'
  if (error === 'already_answered') return 'already-answered'
  if (error === 'conditions_changed') return 'conditions-changed'
  if (error === 'not_started') return 'now-timed'
  return status < 500 ? 'refused' : 'failed'
}
