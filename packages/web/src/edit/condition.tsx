import { outcomesOf, type Part, scaleOf } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { conditionOf, sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import { CheckProperty, OptionText, SelectProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { nameOf, nameOfPage } from './names.ts'

const text = messages.edit.branches

/** On the page: with what it appears, or what is wrong. Nothing, if it is always there. */
export function When({ part }: { part: Part }) {
  const { state, problems } = useEditor()
  const problem = problems.get(part.id)
  if (problem)
    return (
      <p className="when when--wrong">
        <Icon name="alert" />
        <span>{problem.what}</span>
      </p>
    )
  if (!part.showIf) return null
  const condition = conditionOf(state.form, part.showIf)
  return (
    <p className="when">
      <Icon name="when" />
      <span>
        {condition ? (
          <>
            {text.onlyIf} <b>{condition.question}</b> {condition.verb} <b>{condition.answers}</b>
          </>
        ) : (
          text.halfDone
        )}
      </span>
    </p>
  )
}

/** In the properties: whether it only appears with some answers, and which ones. */
export function ConditionProperty({ part }: { part: Part }) {
  const { state, problems, write } = useEditor()
  const { form } = state
  const { id, showIf } = part
  const sources = sourcesFor(form, id).filter(({ questions }) => questions.length > 0)
  const questions = sources.flatMap((each) => each.questions)
  const source = questions.find((question) => question.id === showIf?.question)
  const problem = problems.get(id)
  const ask = (question: string, answers: string[] = []) => write(id, { showIf: { question, answers } })
  return (
    <div className="props__own">
      <CheckProperty
        label={text.condition}
        whyNot={questions.length === 0 && !showIf ? text.noSources : undefined}
        isChecked={showIf !== undefined}
        // Usually it depends on the one that has just been written.
        onChange={(isChecked) => (isChecked ? ask(questions.at(-1)!.id) : write(id, { showIf: undefined }))}
      />
      {showIf && (
        <div className="prop__more">
          <SelectProperty
            id={ids.condition}
            label={text.source}
            problem={source ? (problem?.isOfCondition ? problem.what : undefined) : text.sourceGone}
            value={source?.id ?? ''}
            onChange={(question) => ask(question)}
          >
            {!source && <option value="">{text.chooseSource}</option>}
            {sources.map(({ page, questions: here }) => (
              <optgroup
                key={page.id}
                label={messages.edit.properties.pageNumber(form.pages.indexOf(page) + 1, nameOfPage(page))}
              >
                {here.map((question) => (
                  <option key={question.id} value={question.id}>
                    {nameOf({ kind: 'question', part: question })}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectProperty>
          {source && (
            <fieldset className="prop">
              <legend className="question__label">{text.answers}</legend>
              <div className={`options${scaleOf(source) ? ' options--levels' : ''}`}>
                {outcomesOf(source).map((outcome) => (
                  <label key={outcome.id} className="option">
                    <input
                      className="option__mark"
                      type="checkbox"
                      checked={showIf.answers.includes(outcome.id)}
                      onChange={({ target }) =>
                        ask(
                          source.id,
                          // In their order, and without the ones that there were before.
                          outcomesOf(source)
                            .map((each) => each.id)
                            .filter((each) =>
                              each === outcome.id ? target.checked : showIf.answers.includes(each),
                            ),
                        )
                      }
                    />
                    <OptionText name={outcome.label.trim() || messages.edit.untitled.option} />
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <p className="prop__help">{text.conditionHelp}</p>
        </div>
      )}
    </div>
  )
}
