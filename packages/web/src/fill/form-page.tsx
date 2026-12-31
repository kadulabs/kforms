import type { PublishedForm } from '@kforms/api'
import { type Form, type Page, questionsOf } from '@kforms/core'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLoaderData, useNavigate, useSearchParams } from 'react-router'
import { sendSubmission } from '../api.ts'
import { messages } from '../messages.ts'
import { Footer, Icon, useInstitution } from '../pages/parts.tsx'
import { clearDraft, readDraft, saveDraft } from './draft.ts'
import { PageStep } from './page-step.tsx'
import { ReviewStep } from './review-step.tsx'
import type { Sending, SendProblem } from './send-button.tsx'
import { furthestStep, hasReview, lastStep, stepOf } from './steps.ts'
import { toValues, type Written } from './written.ts'

const text = messages.fill

/** With only one page, its title is usually blank. */
export const titleOf = (page: Page) => page.title.trim() || text.questions

/** A form, from the first page to the review. */
export function FormPage() {
  const published = useLoaderData<PublishedForm>()
  return <Fill key={published.slug} {...published} />
}

function Fill({ slug, version, form }: PublishedForm) {
  const navigate = useNavigate()
  const institution = useInstitution()
  const [draft, setDraft] = useState(() => readDraft(slug))
  // It changes when all is erased, to start with new fields.
  const [round, setRound] = useState(0)
  const [params] = useSearchParams()
  const [sending, setSending] = useState<Sending>({ isSending: false })

  const { written, savedAt } = draft
  const furthest = furthestStep(form, written)
  const asked = params.get('step')
  const step = stepOf(asked, furthest)
  const isReview = step > form.pages.length
  const page = form.pages[step - 1]
  const title = page ? titleOf(page) : messages.review.title
  const hasTitle = page?.title.trim() !== ''
  const heading = useFocusOnChange(step)

  // What is being sent does not change in the meantime.
  const write = (next: Written) => {
    if (!sending.isSending) setDraft(saveDraft(slug, next))
  }
  const send = async () => {
    if (sending.isSending) return
    setSending({ isSending: true })
    // It is saved before: if the answer does not arrive, and the page is closed, the next time it is the same one.
    const key = draft.key ?? crypto.randomUUID()
    setDraft(saveDraft(slug, written, key))
    try {
      const receipt = await sendSubmission(slug, { version, key, answers: toValues(form, written) })
      if (typeof receipt === 'object') {
        clearDraft(slug)
        await navigate(`/${slug}/sent`, { replace: true, state: { receipt } })
      } else setSending({ isSending: false, problem: problemOf(receipt) })
    } catch {
      setSending({ isSending: false, problem: 'failed' })
    }
  }
  const erase = () => {
    if (!confirm(text.confirmErase)) return
    clearDraft(slug)
    setDraft({ written: {} })
    setRound(round + 1)
  }

  // The address says the step where one is, also when it asked for one that cannot be seen yet.
  if (asked !== null && asked !== `${step}`) return <Navigate to={`?step=${step}`} replace />

  const isBlank = Object.keys(written).length === 0
  return (
    <div className="layout" lang={form.language}>
      <title>{[...(hasTitle ? [title] : []), form.title, institution].join(' · ')}</title>
      <header className="layout__side layout__side--form">
        <Link className="identity identity--small" to="/">
          {institution}
        </Link>
        <div className={`form-intro${step > 1 ? ' form-intro--later' : ''}`}>
          <h1>{form.title}</h1>
          {form.description && <p className="form-intro__about">{form.description}</p>}
        </div>
        <div className="progress">
          {hasReview(form) ? (
            <Steps form={form} step={step} furthest={furthest} />
          ) : (
            <p className="facts">{text.total(questionsOf(form.pages).length)}</p>
          )}
          {!isBlank && <Saved at={savedAt} />}
        </div>
      </header>
      <div className="layout__main">
        <main className="page page--form">
          <div className="page__head">
            <h2 ref={heading} tabIndex={-1} className={hasTitle ? undefined : 'visually-hidden'}>
              {title}
            </h2>
            <p className="page__note">
              {isReview ? (
                messages.review.note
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
          {!isBlank && (
            <button type="button" className="link-button erase" onClick={erase}>
              {text.erase}
            </button>
          )}
        </main>
        <Footer />
      </div>
    </div>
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
        <span className="saved__detail"> {at ? text.savedDetail(whenSaved(at)) : text.notSavedDetail}</span>
      </span>
    </p>
  )
}

/** Without it, who does not see the page would not know that it has changed. The first time, it is the browser that says it. */
function useFocusOnChange(step: number) {
  const heading = useRef<HTMLHeadingElement>(null)
  const last = useRef(step)
  useEffect(() => {
    if (last.current !== step) heading.current?.focus({ preventScroll: true })
    last.current = step
  }, [step])
  return heading
}

/** From the status that the server has answered. */
function problemOf(status: number): SendProblem {
  if (status === 429) return 'too-many'
  return status < 500 ? 'refused' : 'failed'
}

/** Today, the hour is enough. */
function whenSaved(date: Date): string {
  const isToday = date.toDateString() === new Date().toDateString()
  const time = date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })
  return isToday
    ? `a las ${time}`
    : `el ${date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} a las ${time}`
}
