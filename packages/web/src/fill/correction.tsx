import type { Correction } from '@kaduforms/api'
import { type Form, questionsOf } from '@kaduforms/core'
import { Link, useLocation } from 'react-router'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { deadline } from '../when.ts'
import type { Going, Way } from './steps.ts'
import { toValues, type Written } from './written.ts'

interface Props {
  correction: Correction
  whole: Form
  way: Way
  isReview: boolean
  /** As it is now, and as it was sent. */
  written: Written
  sent: Written
}

/** What who reviews a request has asked its person to correct, with a link to each thing. */
export function ToCorrect({ correction, whole, way, isReview, written, sent }: Props) {
  const words = useWords()
  const text = words.change.correction
  const { asked, message, until } = correction
  const [now, before] = [toValues(whole, written), toValues(whole, sent)]
  const isChanged = (id: string) => JSON.stringify(now[id]) !== JSON.stringify(before[id])
  const questions = questionsOf(whole.pages).filter(({ id }) => asked[id])
  return (
    <section className="block block--fit to-correct" aria-labelledby="what-to-correct">
      <h2 className="block__title" id="what-to-correct">
        {text.title}
      </h2>
      <div className="to-correct__body">
        {message && <p className="remark__said">{message}</p>}
        {questions.length > 0 && (
          <ul className="to-correct__list">
            {questions.map(({ id, label }) => (
              <li key={id} className={isChanged(id) ? 'to-correct__done' : undefined}>
                <Icon name={isChanged(id) ? 'hit' : 'pending'} />
                <div>
                  <p>
                    <ToQuestion id={id} label={label} way={way} isReview={isReview} />
                    {isChanged(id) && <span className="to-correct__state"> · {text.isChanged}</span>}
                  </p>
                  <p className="to-correct__why">{asked[id]}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="to-correct__note">
          <strong>{words.own.request.until(deadline(new Date(until), words))}</strong> {text.note}
        </p>
      </div>
    </section>
  )
}

/** Only its name, if with what has been answered it does not appear now. */
function ToQuestion({
  id,
  label,
  way,
  isReview,
}: { id: string; label: string } & Pick<Props, 'way' | 'isReview'>) {
  const langOf = useLang()
  const { toReview = false } = (useLocation().state ?? {}) as Going
  const index = way.form.pages.findIndex((page) => questionsOf([page]).some((question) => question.id === id))
  if (index === -1) return <strong lang={langOf(label)}>{label}</strong>
  const state: Going = { question: id, ...((isReview || toReview) && { toReview: true }) }
  return (
    <Link to={`?step=${index + 1}`} state={state} lang={langOf(label)}>
      {label}
    </Link>
  )
}

/** Before the field of a question, why it has to be corrected. */
export function AskedNote({ id, why }: { id: string; why: string }) {
  const { change: text } = useWords()
  return (
    <div className="remark remark--asked" id={id}>
      <p className="remark__who">{text.correction.why}</p>
      <p className="remark__said">{why}</p>
    </div>
  )
}

/** What its person wants to say to who reviews it. */
export function Explain({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { change: text } = useWords()
  return (
    <section className="block explain">
      <label className="question__label" htmlFor="explain">
        {text.correction.explain}
      </label>
      <p className="question__help" id="explain-help">
        {text.correction.explainHelp}
      </p>
      <textarea
        className="input"
        id="explain"
        rows={2}
        maxLength={2000}
        aria-describedby="explain-help"
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
    </section>
  )
}
