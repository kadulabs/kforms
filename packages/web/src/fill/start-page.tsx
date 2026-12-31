import type { TimedForm } from '@kforms/api'
import { type ReactNode, useState } from 'react'
import { messages } from '../messages.ts'
import { atTime } from '../when.ts'
import { AsWho } from './as-who.tsx'
import { inWords } from './clock.ts'
import { FormCover, FormFrame } from './form-frame.tsx'

const text = messages.start

export type StartProblem = keyof typeof text.problems

interface Props {
  form: TimedForm
  isTrial?: boolean
  /** It returns what is wrong, if something is. */
  onStart: () => Promise<StartProblem | undefined>
}

/** What has to be known before the time begins. The questions, not yet. */
export function StartPage({ form, isTrial = false, onStart }: Props) {
  const { slug, respondent, closesAt, minutes, available } = form
  const [isStarting, setIsStarting] = useState(false)
  const [problem, setProblem] = useState<StartProblem>()
  const start = async () => {
    if (isStarting) return
    setIsStarting(true)
    setProblem(await onStart())
    setIsStarting(false)
  }
  const isLess = available < minutes
  const who = respondent && <AsWho respondent={respondent} address={isTrial ? undefined : `/${slug}`} />
  const about = (
    <>
      <h2 className="message__title">{text.title(available < 1 ? text.aMoment : inWords(available))}</h2>
      <p className="message__text">
        {isLess && `${text.isLess(inWords(minutes), atTime(new Date(closesAt!)))} `}
        {text.detail}
      </p>
      <Problem>{problem && text.problems[problem]}</Problem>
    </>
  )
  const button = (
    <button
      type="button"
      className="button button--primary"
      aria-disabled={isStarting || undefined}
      onClick={() => void start()}
    >
      {isStarting ? text.starting : text.start}
    </button>
  )
  const common = { form, closesAt, isTrial }
  // It is already a page before the questions.
  if (form.look?.cover === 'page')
    return (
      <FormCover {...common}>
        {who}
        <div className="cover__time">{about}</div>
        <div className="cover__start">{button}</div>
      </FormCover>
    )
  return (
    <FormFrame {...common}>
      {who}
      <div className="block block--fit">
        <div className="message">
          {about}
          {button}
        </div>
      </div>
    </FormFrame>
  )
}

const Problem = ({ children }: { children: ReactNode }) => (
  <div role="alert">{children && <p className="notice notice--problem">{children}</p>}</div>
)
