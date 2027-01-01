import type { MemberList, Part } from '@kaduforms/api'
import { useId, useState } from 'react'
import { PickList } from '../collections/pick-list.tsx'
import { messages } from '../messages.ts'
import { Confirm } from './confirm.tsx'

const text = messages.members.parts

interface Props {
  title: string
  action: string
  questions: MemberList['questions']
  /** What was chosen. */
  part: Part | undefined
  onSave: (part: Part) => Promise<void>
  onClose: () => void
}

/** Which submissions somebody sees: the ones with any of some answers to a question. */
export function PartDialog({ title, action, questions, part, onSave, onClose }: Props) {
  const id = useId()
  const chosen = questions.find((question) => question.id === part?.question)
  const [question, setQuestion] = useState(chosen ?? questions[0]!)
  const [marked, setMarked] = useState(
    chosen ? part!.options.filter((option) => chosen.options.some((each) => each.id === option)) : [],
  )
  const [problem, setProblem] = useState<string>()
  const save = async () => {
    setProblem(marked.length === 0 ? text.choose : undefined)
    if (marked.length > 0) await onSave({ question: question.id, options: marked })
  }
  return (
    <Confirm title={title} detail={text.detail} action={action} isForm onConfirm={save} onClose={onClose}>
      {questions.length > 1 ? (
        <div className="confirm__field">
          <label className="question__label" htmlFor={id}>
            {text.question}
          </label>
          <select
            className="input"
            id={id}
            value={question.id}
            onChange={({ target }) => {
              setQuestion(questions.find((other) => other.id === target.value)!)
              setMarked([])
              setProblem(undefined)
            }}
          >
            {questions.map((other) => (
              <option key={other.id} value={other.id}>
                {other.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <p className="question__label confirm__field">{question.label}</p>
      )}
      <PickList
        key={question.id}
        label={question.label}
        items={question.options.map((option) => ({ id: option.id, name: option.label }))}
        marked={marked}
        onChange={setMarked}
        find={{ label: text.search, none: text.noneFound }}
        problem={problem}
      />
    </Confirm>
  )
}

interface PartNoteProps {
  questions: MemberList['questions']
  part: Part
  /** But it sees all of them, because whoever signs in does. */
  seesAll?: boolean
  /** To choose others, for who decides it. */
  onChange?: (() => void) | undefined
  /** Of whom they are, for who does not see it. */
  whom: string
}

/** Which submissions somebody sees, in a few words. */
export function PartNote({ questions, part, seesAll = false, onChange, whom }: PartNoteProps) {
  const question = questions.find(({ id }) => id === part.question)
  const names = question?.options.filter(({ id }) => part.options.includes(id)).map(({ label }) => label)
  return (
    <p className="member__part">
      <span>
        {names ? (
          <>
            {question!.label}: <strong>{names.join(', ')}</strong>
          </>
        ) : (
          text.isGone
        )}
      </span>
      {onChange && questions.length > 0 && (
        <button type="button" className="link-button" aria-haspopup="dialog" onClick={onChange}>
          {text.change}
          <span className="visually-hidden">{whom}</span>
        </button>
      )}
      {seesAll && <span className="member__but">{text.everyoneSees}</span>}
    </p>
  )
}
