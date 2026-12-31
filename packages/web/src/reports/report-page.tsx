import type { ReportReason } from '@kaduforms/api'
import { type AnswerProblem, problemText, readEmail } from '@kaduforms/core'
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Link, useLoaderData } from 'react-router'
import { reportForm, statusOf } from '../api.ts'
import { FormFrame } from '../fill/form-frame.tsx'
import type { AboutForm } from '../fill/form-intro.tsx'
import { told } from '../fill/kept.ts'
import { FootLinks, Icon, useInstallation } from '../pages/parts.tsx'
import { NotFound } from '../pages/problem.tsx'
import { InLanguage, useTranslated, useWords } from '../words/reading-in.tsx'

export interface ToReport {
  slug: string
  /** Neither its look nor its contact: they can be a part of the trick. */
  about: Pick<AboutForm, 'language' | 'title' | 'translations'>
}

/** Where anybody tells who runs the installation that a form looks like a trick. */
export function ReportPage() {
  const opened = useLoaderData<ToReport>()
  if (!useInstallation().takesReports) return <NotFound />
  return (
    <InLanguage form={opened.about}>
      <Report {...opened} />
    </InLanguage>
  )
}

function Report({ slug, about }: ToReport) {
  const { report: text, madeWith } = useWords()
  const form = useTranslated(about)
  const [reasons, setReasons] = useState<ReportReason[]>()
  const footer = (
    <>
      <p>{madeWith}</p>
      <FootLinks />
    </>
  )
  return (
    <FormFrame form={form} part={reasons ? text.done.title : text.title} footer={footer}>
      {reasons ? (
        <Thanks isAboutPasswords={reasons.includes('passwords')} />
      ) : (
        <Telling slug={slug} onDone={setReasons} />
      )}
    </FormFrame>
  )
}

const allReasons: ReportReason[] = ['passwords', 'impostor', 'personal', 'offensive', 'other']

/** The same one all the day: what this browser tells again of a form takes the place of what it had told. */
function keyOf(slug: string): string {
  const today = new Date().toDateString()
  const [day, kept] = told.find(slug)?.split('/') ?? []
  if (day === today && kept) return kept
  const key = crypto.randomUUID()
  told.keep(slug, `${today}/${key}`)
  return key
}

type Wrong = Partial<Record<'reasons' | 'details' | 'email' | 'all', string>>

function Telling({ slug, onDone }: { slug: string; onDone: (reasons: ReportReason[]) => void }) {
  const { report: text, fill, language } = useWords()
  const { institution } = useInstallation()
  const id = useId()
  const [reasons, setReasons] = useState<ReportReason[]>([])
  const [details, setDetails] = useState('')
  const [email, setEmail] = useState('')
  const [wrong, setWrong] = useState<Wrong>({})
  const [isSending, setIsSending] = useState(false)
  const fields = useRef<HTMLFormElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  const check = (): Wrong => {
    const notAnEmail: AnswerProblem = { code: 'not-an-email' }
    return {
      ...(reasons.length === 0 && { reasons: text.noReason }),
      ...(reasons.includes('other') && !details.trim() && { details: text.noDetails }),
      ...(email.trim() && !readEmail(email) && { email: problemText(notAnEmail, undefined, language) }),
    }
  }
  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (isSending) return
    const found = check()
    setWrong(found)
    const [first] = Object.keys(found)
    if (first) return fields.current!.querySelector<HTMLElement>(`[name='${first}']`)!.focus()
    setIsSending(true)
    try {
      await reportForm(slug, {
        key: keyOf(slug),
        reasons,
        ...(details.trim() && { details: details.trim() }),
        ...(email.trim() && { email: email.trim() }),
      })
      onDone(reasons)
    } catch (error) {
      setWrong({ all: statusOf(error) === 429 ? text.tooMany : text.failed })
      setIsSending(false)
    }
  }
  const choose = (reason: ReportReason) =>
    setReasons(allReasons.filter((each) => reasons.includes(each) !== (each === reason)))

  const problem = (name: keyof Wrong) =>
    wrong[name] && (
      <p className="question__error" id={`${id}-${name}-error`}>
        <Icon name="alert" />
        <span>
          <span className="visually-hidden">{fill.error}</span> {wrong[name]}
        </span>
      </p>
    )
  const describedBy = (name: keyof Wrong) =>
    [wrong[name] && `${id}-${name}-error`, name !== 'reasons' && `${id}-${name}-help`]
      .filter(Boolean)
      .join(' ') || undefined
  const field = (name: 'details' | 'email', label: string, help: string, input: ReactNode) => (
    <div className="prop">
      <label className="question__label" htmlFor={`${id}-${name}`}>
        {label}
      </label>
      {input}
      {problem(name)}
      <p className="prop__help" id={`${id}-${name}-help`}>
        {help}
      </p>
    </div>
  )
  const common = (name: 'details' | 'email') => ({
    className: 'input',
    id: `${id}-${name}`,
    name,
    'aria-invalid': wrong[name] ? true : undefined,
    'aria-describedby': describedBy(name),
  })
  return (
    <>
      <Link className="back" to={`/${slug}`}>
        <Icon name="back" />
        {text.back}
      </Link>
      <div className="sharing__intro">
        <h2 ref={heading} className="toolbar__title" tabIndex={-1}>
          {text.title}
        </h2>
        <p className="page__text">{text.detail(institution)}</p>
      </div>
      <div role="alert">{wrong.all && <p className="notice notice--problem">{wrong.all}</p>}</div>
      <form ref={fields} className="telling" noValidate onSubmit={(event) => void send(event)}>
        <div className="block block--short">
          <div className="props">
            <fieldset
              className={`prop${wrong.reasons ? ' question--error' : ''}`}
              aria-describedby={describedBy('reasons')}
            >
              <legend className="question__label">
                {text.why}{' '}
                <span className="question__required" aria-hidden="true">
                  *
                </span>
                <span className="visually-hidden">({fill.required})</span>
              </legend>
              {problem('reasons')}
              <div className="options">
                {allReasons.map((reason) => (
                  <label key={reason} className="option">
                    <input
                      className="option__mark"
                      type="checkbox"
                      name="reasons"
                      checked={reasons.includes(reason)}
                      onChange={() => choose(reason)}
                    />
                    <OptionName name={text.reasons[reason]} />
                  </label>
                ))}
              </div>
            </fieldset>
            {field(
              'details',
              text.details,
              text.detailsHelp,
              <textarea
                {...common('details')}
                rows={3}
                maxLength={1000}
                value={details}
                onChange={({ target }) => setDetails(target.value)}
              />,
            )}
            {field(
              'email',
              text.email,
              text.emailHelp,
              <input
                {...common('email')}
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={({ target }) => setEmail(target.value)}
              />,
            )}
          </div>
        </div>
        <div className="passing__do">
          <Link className="button" to={`/${slug}`}>
            {text.cancel}
          </Link>
          <button type="submit" className="button button--primary" aria-disabled={isSending || undefined}>
            {text.send}
          </button>
        </div>
      </form>
    </>
  )
}

const OptionName = ({ name }: { name: string }) => (
  <span className="option__text">
    <span className="option__name" data-name={name}>
      {name}
    </span>
  </span>
)

/** If somebody has already written its password, that is more urgent than the form. */
function Thanks({ isAboutPasswords }: { isAboutPasswords: boolean }) {
  const {
    title,
    detail,
    password: [question, before, after],
  } = useWords().report.done
  const { contact } = useInstallation()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <div className="block block--fit">
      <div className="message">
        <h2 ref={heading} className="message__title" tabIndex={-1}>
          {title}
        </h2>
        <p className="message__text">{detail}</p>
        {isAboutPasswords && contact && (
          <div className="notice notice--changed">
            <p>
              <strong>{question}</strong> {before} <a href={`mailto:${contact}`}>{contact}</a>
              {after}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
