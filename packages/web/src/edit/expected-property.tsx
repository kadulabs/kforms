import { expectedOptions, type Option, type Question, teamQuestionsOf } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { useEditor } from './context.ts'
import { CheckProperty } from './fields.tsx'

const text = messages.edit.expected

interface Props {
  question: Extract<Question, { type: 'choice' | 'choices' }>
  onChange: (changes: { expected: Props['question']['expected']; options?: Option[] }) => void
}

/** In the properties: whether one submission is awaited for each option, to know which ones are missing. */
export function ExpectedProperty({ question, onChange }: Props) {
  const { id, options, expected } = question
  const { form } = useEditor().state
  // The unit would be waiting for itself.
  if (teamQuestionsOf(form).some((each) => each.id === id)) return null
  return (
    <>
      <CheckProperty
        label={text.title}
        help={text.titleHelp}
        whyNot={
          expectedOptions(question).length === 0 && !expected ? messages.edit.places.noOptions : undefined
        }
        isChecked={expected !== undefined}
        onChange={(isChecked) => onChange({ expected: isChecked ? 'any' : undefined })}
      />
      {expected && (
        <div className="prop__more" role="group" aria-label={text.title}>
          <CheckProperty
            label={text.once}
            help={text.onceHelp}
            isChecked={expected === 'once'}
            onChange={(isOnce) =>
              onChange({
                expected: isOnce ? 'once' : 'any',
                // There is already only one of each.
                ...(isOnce && { options: options.map(({ places: _places, ...option }) => option) }),
              })
            }
          />
          <p className="prop__help">{text.where}</p>
        </div>
      )}
    </>
  )
}
