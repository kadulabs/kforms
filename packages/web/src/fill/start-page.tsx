import type { TimedForm } from '@kaduforms/api'
import { type ReactNode, useState } from 'react'
import { useTranslated, useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import { atTime } from '../when.ts'
import { AsWho } from './as-who.tsx'
import { inWords } from './clock.ts'
import { FormCover, FormFrame } from './form-frame.tsx'

export type StartProblem = keyof Words['start']['problems']

interface Props {
  form: TimedForm
  isTrial?: boolean
  isInvited?: boolean
  /** It returns what is wrong, if something is. */
  onStart: () => Promise<StartProblem | undefined>
}

/** What has to be known before the time begins. The questions, not yet. */
export function StartPage({ form: whole, isTrial = false, isInvited = false, onStart }: Props) {
  const words = useWords()
  const { start: text } = words
  const form = useTranslated(whole)
  const { slug, respondent, closesAt, score, minutes, available } = form
  const [isStarting, setIsStarting] = useState(false)
  const [problem, setProblem] = useState<StartProblem>()
  const start = async () => {
    if (isStarting) return
    setIsStarting(true)
    setProblem(await onStart())
    setIsStarting(false)
  }
  const isLess = available < minutes
  const who = (
    <AsWho respondent={respondent} isInvited={isInvited} address={isTrial ? undefined : `/${slug}`} />
  )
  const about = (
    <>
      <h2 className="message__title">
        {text.title(available < 1 ? text.aMoment : inWords(available, words))}
      </h2>
      <p className="message__text">
        {isLess && `${text.isLess(inWords(minutes, words), atTime(new Date(closesAt!), words))} `}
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
  const common = { form, closesAt, score, isTrial }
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
