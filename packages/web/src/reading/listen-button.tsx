import { type Block, primaryOf } from '@kaduforms/core'
import { isHelpOpen } from '../fill/more-help.tsx'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { hush, speak, spoken } from './speech.ts'

interface Props {
  block: Block
  language: string
  /** What is above it in the page, if nothing else says it. */
  before: () => (string | undefined)[]
  isAloud: boolean
}

/** To hear a block, and to stop it. */
export function ListenButton({ block, language, before, isAloud }: Props) {
  const words = useWords()
  const { reading: text } = words
  return (
    <button
      type="button"
      className={`link-button listen${isAloud ? ' listen--on' : ''}`}
      onClick={() =>
        isAloud
          ? hush()
          : speak(
              spoken(block, primaryOf(language) === words.language ? words : undefined, before(), isHelpOpen),
              language,
            )
      }
    >
      <Icon name={isAloud ? 'stop' : 'listen'} />
      {isAloud ? text.stop : text.listen}
      <span className="visually-hidden">
        {' '}
        {block.title?.trim() ? words.quoted(block.title.trim()) : text.theQuestions}
      </span>
    </button>
  )
}
