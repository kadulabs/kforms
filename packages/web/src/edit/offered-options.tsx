import { type Option, outcomesOf, type Question } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import { CheckProperty, OptionText, SelectProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { SourceOptions } from './source-options.tsx'

const text = messages.edit.branches.offered

interface Props {
  question: Extract<Question, { type: 'choice' | 'choices' }>
  onChange: (changes: { optionsBy: string | undefined; options: Option[] }) => void
}

/** In the properties: whether some options can only be chosen with some answers to another question, and with which ones. */
export function OfferedOptions({ question: { id, options, optionsBy }, onChange }: Props) {
  const { state, problems } = useEditor()
  const sources = sourcesFor(state.form, id)
    .map(({ page, questions }) => ({
      page,
      questions: questions.filter((each) => each.type !== 'consent' && outcomesOf(each).length > 0),
    }))
    .filter(({ questions }) => questions.length > 0)
  const questions = sources.flatMap((each) => each.questions)
  const source = questions.find((each) => each.id === optionsBy)
  const problem = problems.get(id)
  /** With another question, what was said of the one of before is not true any more. */
  const ask = (next: string | undefined) =>
    onChange({ optionsBy: next, options: options.map(({ onlyWith: _onlyWith, ...option }) => option) })
  const offer = (option: string, answer: string, isOffered: boolean) =>
    onChange({
      optionsBy,
      options: options.map((each) => {
        if (each.id !== option) return each
        const { onlyWith = [], ...rest } = each
        const answers = outcomesOf(source!)
          .map((outcome) => outcome.id)
          .filter((other) => (other === answer ? isOffered : onlyWith.includes(other)))
        return answers.length > 0 ? { ...rest, onlyWith: answers } : rest
      }),
    })
  // «None of the above» is always there.
  const own = options.filter(({ above }) => !above)
  return (
    <>
      <CheckProperty
        label={text.onlySome}
        help={text.onlySomeHelp}
        whyNot={questions.length === 0 && !optionsBy ? text.noSources : undefined}
        isChecked={optionsBy !== undefined}
        onChange={(isChecked) => ask(isChecked ? questions.at(-1)!.id : undefined)}
      />
      {optionsBy !== undefined && (
        <div className="prop__more" role="group" aria-label={text.onlySome}>
          <SelectProperty
            id={ids.optionsBy}
            label={text.source}
            problem={
              source ? (problem?.isOptions ? problem.what : undefined) : messages.edit.branches.sourceGone
            }
            value={source?.id ?? ''}
            onChange={ask}
          >
            {!source && <option value="">{messages.edit.branches.chooseSource}</option>}
            <SourceOptions sources={sources} />
          </SelectProperty>
          {source &&
            outcomesOf(source).map(({ id: answer, label }) => {
              const name = label.trim() || messages.edit.untitled.option
              const total = own.filter(({ onlyWith }) => !onlyWith || onlyWith.includes(answer)).length
              return (
                <details key={answer} className="fold offered">
                  <summary>
                    <span className="question__label">{text.with(name)}</span>
                    <span className="fold__state">{text.count(total)}</span>
                    <Icon name="menu" />
                  </summary>
                  <div className="options">
                    {own.map((option) => (
                      <label key={option.id} className="option">
                        <input
                          className="option__mark"
                          type="checkbox"
                          checked={option.onlyWith?.includes(answer) ?? false}
                          onChange={({ target }) => offer(option.id, answer, target.checked)}
                        />
                        <OptionText
                          name={option.label.trim() || messages.edit.untitled.option}
                          description={option.onlyWith ? undefined : text.always}
                        />
                      </label>
                    ))}
                  </div>
                </details>
              )
            })}
          <p className="prop__help">{text.help}</p>
        </div>
      )}
    </>
  )
}
