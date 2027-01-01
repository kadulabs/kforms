import type { QuestionTypeName } from '@kaduforms/core'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.edit
/** In the order in which they are offered: what is written, chosen and rated, what says who somebody is, and what is attached or accepted. */
const groups: QuestionTypeName[][] = [
  ['text', 'number', 'date', 'time'],
  ['choice', 'choices', 'yes-no'],
  ['rating', 'nps', 'matrix', 'ranking'],
  ['email', 'phone', 'web', 'identity', 'postcode', 'iban'],
  ['file', 'consent'],
]

export function QuestionTypes({ onChoose }: { onChoose: (type: QuestionTypeName) => void }) {
  return groups.map((types) => (
    <ul key={types[0]}>
      {types.map((type) => (
        <li key={type}>
          <button type="button" className="menu__item type" onClick={() => onChoose(type)}>
            <Icon name={type} />
            <strong>{text.types[type].name}</strong> <span>{text.types[type].hint}</span>
          </button>
        </li>
      ))}
    </ul>
  ))
}

interface Props {
  className: 'insert' | 'add-last'
  /** For who does not see it: «after such question». */
  where: string
  onChoose: (type: QuestionTypeName) => void
}

export function AddMenu({ className, where, onChoose }: Props) {
  const summary = (
    <>
      <Icon name="plus" />
      <span>
        {text.addQuestion} <span className="visually-hidden">{where}</span>
      </span>
    </>
  )
  return (
    <Menu className={className} summary={summary}>
      {(close) => (
        <QuestionTypes
          onChoose={(type) => {
            close()
            onChoose(type)
          }}
        />
      )}
    </Menu>
  )
}
