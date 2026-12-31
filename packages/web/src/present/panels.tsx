import { useId, useState } from 'react'
import { messages } from '../messages.ts'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { Icon } from '../pages/parts.tsx'
import { es } from '../words/es.ts'
import { Panel } from './panel.tsx'
import { type Asked, isShown, search } from './questions.ts'

const text = messages.present

interface KeysProps {
  isQuiz: boolean
  hasLetters: boolean
  onLetters: (hasLetters: boolean) => void
  onClose: () => void
}

const list: [name: keyof typeof text.keyList, keys: string[]][] = [
  ['next', ['→', text.keyNames.space]],
  ['previous', ['←']],
  ['results', ['R']],
  ['right', ['C']],
  ['code', ['Q']],
  ['goTo', ['L']],
  ['more', ['↓']],
  ['full', ['F']],
  ['leave', ['Esc']],
]

/** What each key does. */
export const KeyList = ({ isQuiz, hasLetters, onLetters, onClose }: KeysProps) => (
  <Panel title={text.keys} onClose={onClose}>
    <dl className="keycaps">
      {list
        .filter(([name]) => isQuiz || name !== 'right')
        .map(([name, keys]) => (
          <div key={name}>
            <dt>{text.keyList[name]}</dt>
            <dd>
              {keys.map((key) => (
                <kbd key={key} className="keycap">
                  {key}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
    </dl>
    <p className="keycaps__more">{text.remote}</p>
    <label className="option">
      <input
        className="option__mark"
        type="checkbox"
        checked={hasLetters}
        onChange={({ target }) => onLetters(target.checked)}
      />
      <span className="option__text">{text.withLetters(isQuiz)}</span>
    </label>
  </Panel>
)

interface QuestionListProps {
  asked: Asked[]
  /** The number of the one that is being seen. */
  current: number
  onChoose: (number: number) => void
  onClose: () => void
}

/** All of them, to go to any. */
export function QuestionList({ asked, current, onChoose, onClose }: QuestionListProps) {
  const id = useId()
  const [written, setWritten] = useState('')
  const found = search(asked, written)
  const pages = [...new Set(found.map(({ page }) => page))]
  const goToFirst = () => {
    const first = found.find(isShown)
    if (written.trim() && first) onChoose(first.number)
  }
  const box = (
    <search className="search">
      <Icon name="search" />
      <input
        className="input"
        type="search"
        aria-label={text.searchHeard}
        placeholder={text.search}
        autoComplete="off"
        value={written}
        onChange={({ target }) => setWritten(target.value)}
        onKeyDown={({ key }) => key === 'Enter' && goToFirst()}
      />
    </search>
  )
  return (
    <Panel title={text.goTo} isWide head={box} onClose={onClose}>
      <div className="show__questions">
        {pages.map((page) => (
          <section key={page.id} aria-labelledby={`${id}-${page.id}`}>
            <h3 id={`${id}-${page.id}`}>{page.title.trim() || es.fill.questions}</h3>
            <ol>
              {found
                .filter((each) => each.page === page)
                .map((each) => (
                  <li key={each.number}>
                    <Name asked={each} isCurrent={each.number === current} onChoose={onChoose} />
                  </li>
                ))}
            </ol>
          </section>
        ))}
      </div>
      <p className="keycaps__more" role="status">
        {found.length === 0 && text.noneFound}
      </p>
    </Panel>
  )
}

interface NameProps extends Pick<QuestionListProps, 'onChoose'> {
  asked: Asked
  isCurrent: boolean
}

function Name({ asked, isCurrent, onChoose }: NameProps) {
  const { number, question } = asked
  const name = <OnlyFormulas text={question.label} marks={question.format?.label} />
  if (!isShown(asked))
    return (
      <span>
        <b>{number}</b>
        <span>
          {name}
          <small>{text.notShown}</small>
        </span>
      </span>
    )
  return (
    <button type="button" aria-current={isCurrent || undefined} onClick={() => onChoose(number)}>
      <b>{number}</b>
      <span>{name}</span>
    </button>
  )
}
