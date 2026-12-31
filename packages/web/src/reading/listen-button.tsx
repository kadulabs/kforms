import type { Block } from '@kforms/core'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { hush, speak, spoken } from './speech.ts'

const text = messages.reading

interface Props {
  block: Block
  language: string
  /** What is above it in the page, if nothing else says it. */
  before: (string | undefined)[]
  isAloud: boolean
}

/** To hear a block, and to stop it. */
export const ListenButton = ({ block, language, before, isAloud }: Props) => (
  <button
    type="button"
    className={`link-button listen${isAloud ? ' listen--on' : ''}`}
    onClick={() => (isAloud ? hush() : speak(spoken(block, before), language))}
  >
    <Icon name={isAloud ? 'stop' : 'listen'} />
    {isAloud ? text.stop : text.listen}
    <span className="visually-hidden">
      {' '}
      {block.title?.trim() ? `«${block.title.trim()}»` : text.theQuestions}
    </span>
  </button>
)
