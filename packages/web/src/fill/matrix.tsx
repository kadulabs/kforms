import type { AnswerProblem } from '@kforms/core'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { chosenIn, type Matrix as MatrixQuestion } from './written.ts'

interface Props {
  question: MatrixQuestion
  id: string
  /** What there is in the field. */
  value: unknown
  problem: AnswerProblem | undefined
  onChange: (value: Record<string, string>) => void
}

/** Several rows, with the same options in each one. In a wide window it is a table, and in a narrow one, one after another. */
export function Matrix({ question, id, value, problem, onChange }: Props) {
  const { rows, options } = question
  const chosen = new Map(Object.entries(chosenIn(question, value)))
  return (
    <div className={`matrix${options.length > 5 ? ' matrix--many' : ''}`}>
      {/* Each option already says its name. */}
      <div className="matrix__head" aria-hidden="true">
        <span />
        {options.map((option) => (
          <span key={option.id}>{option.label}</span>
        ))}
      </div>
      {rows.map((row, index) => {
        const isMissing = problem?.code === 'missing-rows' && !chosen.has(row.id)
        const name = `${id}-${row.id}`
        return (
          <div
            key={row.id}
            className={`matrix__row${isMissing ? ' matrix__row--error' : ''}`}
            role="radiogroup"
            aria-labelledby={`${name}-label`}
            aria-invalid={isMissing || undefined}
          >
            <div className="matrix__name" id={`${name}-label`}>
              {row.label}
              {isMissing && (
                <>
                  {' '}
                  <span className="matrix__error">
                    <Icon name="alert" />
                    {messages.unanswered}
                  </span>
                </>
              )}
            </div>
            {options.map((option, place) => (
              <label key={option.id} className="matrix__option">
                <input
                  className="option__mark"
                  type="radio"
                  name={name}
                  // The summary of the errors goes to the first one.
                  id={index + place === 0 ? id : `${name}-${option.id}`}
                  checked={chosen.get(row.id) === option.id}
                  onChange={() => onChange(Object.fromEntries(chosen.set(row.id, option.id)))}
                />
                <span className="matrix__text">{option.label}</span>
              </label>
            ))}
          </div>
        )
      })}
    </div>
  )
}
