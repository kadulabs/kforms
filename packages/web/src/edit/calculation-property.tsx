import {
  calculationOf,
  canCalculate,
  everyPage,
  type PartChanges,
  type Question,
  questionsOf,
} from '@kaduforms/core'
import { useMemo } from 'react'
import { messages } from '../messages.ts'
import { usableBefore } from './branches.ts'
import { CalculationField } from './calculation-field.tsx'
import { useEditor } from './context.ts'
import { CheckProperty } from './fields.tsx'
import { formulaNames } from './formula-names.ts'
import { ids } from './ids.ts'

const text = messages.edit.calculation

/** What can be said of a question that somebody answers, and not of one that is calculated. */
const ofAnswered = {
  required: undefined,
  requiredIf: undefined,
  points: undefined,
  answerKey: undefined,
  multiline: undefined,
  minLength: undefined,
  maxLength: undefined,
  pattern: undefined,
}

/** In the properties: whether it is calculated instead of being answered, and how. */
export function CalculationProperty({ question }: { question: Question }) {
  const { state, problems, write } = useEditor()
  const { form } = state
  const names = useMemo(() => formulaNames(form), [form])
  if (!canCalculate(question)) return null
  const calculation = calculationOf(question)
  const hasDecimals = question.type === 'number' && question.decimals === undefined
  const found = problems.get(question.id)
  const writeCalculation = (next: object | undefined, more = {}, field?: string) =>
    write(question.id, { ...more, calculation: next } as PartChanges, field)
  return (
    <>
      <CheckProperty
        label={text.isCalculated}
        help={text.help}
        isChecked={calculation !== undefined}
        onChange={(isCalculated) =>
          writeCalculation(
            isCalculated ? { formula: '' } : undefined,
            isCalculated ? { ...ofAnswered, ...(hasDecimals && { decimals: 2 }) } : {},
          )
        }
      />
      {calculation && (
        <div className="prop__more calculation" role="group" aria-label={text.isCalculated}>
          <CalculationField
            id={ids.formula}
            result={question}
            formula={calculation.formula}
            names={names}
            help={text.howHelp}
            problem={found?.isFormula && !found.column ? found.what : undefined}
            sources={[{ questions: usableBefore(form, question.id) }]}
            all={questionsOf(everyPage(form))}
            onChange={(formula, field) => writeCalculation({ ...calculation, formula }, {}, field)}
          >
            <CheckProperty
              label={text.canChange}
              help={text.canChangeHelp}
              isChecked={calculation.canChange ?? false}
              onChange={(isOnlyProposed) => {
                const { formula } = calculation
                writeCalculation(
                  isOnlyProposed ? { formula, canChange: true } : { formula },
                  isOnlyProposed ? {} : ofAnswered,
                )
              }}
            />
          </CalculationField>
        </div>
      )}
    </>
  )
}
