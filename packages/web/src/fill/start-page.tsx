import type { TimedForm } from '@kforms/api'
import { type ReactNode, useState } from 'react'
import { messages } from '../messages.ts'
import { atTime } from '../when.ts'
import { AsWho } from './as-who.tsx'
import { inWords } from './clock.ts'
import { FormCard } from './form-card.tsx'
import { FormFrame } from './form-frame.tsx'
import { LongText } from './rich-text.tsx'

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
  const { slug, title, description, format, respondent, closesAt, minutes, available } = form
  const [isStarting, setIsStarting] = useState(false)
  const [problem, setProblem] = useState<StartProblem>()
  const start = async () => {
    if (isStarting) return
    setIsStarting(true)
    setProblem(await onStart())
    setIsStarting(false)
  }
  const isLess = available < minutes
  return (
    <FormFrame
      form={form}
      isTrial={isTrial}
      side={
        <div className="form-intro">
          <h1>{title}</h1>
          {description && (
            <LongText className="form-intro__about" text={description} marks={format?.description} />
          )}
          <FormCard form={form} closesAt={closesAt} />
        </div>
      }
    >
      {respondent && <AsWho respondent={respondent} address={isTrial ? undefined : `/${slug}`} />}
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{text.title(available < 1 ? text.aMoment : inWords(available))}</h2>
          <p className="message__text">
            {isLess && `${text.isLess(inWords(minutes), atTime(new Date(closesAt!)))} `}
            {text.detail}
          </p>
          <Problem>{problem && text.problems[problem]}</Problem>
          <button
            type="button"
            className="button button--primary"
            aria-disabled={isStarting || undefined}
            onClick={() => void start()}
          >
            {isStarting ? text.starting : text.start}
          </button>
        </div>
      </div>
    </FormFrame>
  )
}

const Problem = ({ children }: { children: ReactNode }) => (
  <div role="alert">{children && <p className="notice notice--problem">{children}</p>}</div>
)
