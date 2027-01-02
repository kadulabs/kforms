import { canBeOfTeam, type QuestionTypeName } from '@kaduforms/core'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.edit
/**
 * In the order in which they are offered: what is written, chosen and rated, what says who somebody is, and what is listed in a
 * table or in the hours of a week, attached, accepted or calculated.
 */
export type NewQuestion = QuestionTypeName | 'calculation'
const groups: NewQuestion[][] = [
  ['text', 'number', 'date', 'time'],
  ['choice', 'choices', 'yes-no'],
  ['rating', 'nps', 'matrix', 'ranking'],
  ['email', 'phone', 'web', 'identity', 'postcode', 'iban'],
  ['table', 'schedule', 'file', 'consent', 'calculation'],
]

interface TypesProps {
  /** There is not any other, so there is nothing to calculate with. */
  isFirst?: boolean
  /** The unit is going to answer it. */
  isOfTeam?: boolean
  onChoose: (type: NewQuestion) => void
}

export function QuestionTypes({ isFirst = false, isOfTeam = false, onChoose }: TypesProps) {
  const isOffered = (type: NewQuestion) =>
    type === 'calculation' ? !isFirst : !isOfTeam || canBeOfTeam(type)
  return groups.map((all) => (
    <ul key={all[0]}>
      {all.filter(isOffered).map((type) => (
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
  isOfTeam?: boolean
  onChoose: (type: NewQuestion) => void
}

export function AddMenu({ className, where, isOfTeam = false, onChoose }: Props) {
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
          isOfTeam={isOfTeam}
          onChoose={(type) => {
            close()
            onChoose(type)
          }}
        />
      )}
    </Menu>
  )
}
