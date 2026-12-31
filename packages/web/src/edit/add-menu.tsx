import type { QuestionTypeName } from '@kforms/core'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.edit
/** In the order in which they are offered. */
const types = Object.keys(text.types) as QuestionTypeName[]

export function QuestionTypes({ onChoose }: { onChoose: (type: QuestionTypeName) => void }) {
  return (
    <ul>
      {types.map((type) => (
        <li key={type}>
          <button type="button" className="menu__item type" onClick={() => onChoose(type)}>
            <Icon name={type} />
            <strong>{text.types[type].name}</strong> <span>{text.types[type].hint}</span>
          </button>
        </li>
      ))}
    </ul>
  )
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
