import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { Icon } from '../pages/parts.tsx'
import { Chart } from '../results/chart.tsx'
import { RightNote, RightOne, rightInRow, rightOptions } from '../results/right.tsx'
import { Scrolled } from './more.tsx'
import { type Asked, choicesOf } from './questions.ts'
import { Address, Code, type Where } from './where.tsx'
import { Written } from './written.tsx'

const text = messages.present

/** With more letters, its title is smaller. */
const longTitle = 105
/** With more, what there is to choose goes in two columns. */
const manyChoices = 8

/** Why the results are not seen. */
export type Hidden = 'chosen' | 'few' | 'written' | 'nobody'

interface Props {
  slug: string
  asked: Asked
  hidden: Hidden | undefined
  onShow: () => void
  /** Of a questionnaire: which one is right. */
  showsRight: boolean
  /** Nothing if it does not receive submissions. */
  where: Where | undefined
}

/** A question, with what has been answered to it. */
export function Slide({ slug, asked: { question, results }, hidden, onShow, showsRight, where }: Props) {
  const { label, format } = question
  const { answered, summary } = results
  return (
    <>
      <div className="show__head">
        <div>
          <h1 id="now" className={label.length > longTitle ? 'show__long' : undefined}>
            <OnlyFormulas text={label} marks={format?.label} />
          </h1>
          {showsRight && <RightNote question={question} isAlone />}
        </div>
        {answered > 0 && (
          <p className="show__answered">
            <b>{answered.toLocaleString('es-ES')}</b> {text.answers(answered)}
          </p>
        )}
      </div>
      {hidden || !summary ? (
        <Scrolled className="show__waiting">
          <div>
            <State hidden={hidden ?? 'nobody'} onShow={onShow} />
            <Choices question={question} showsRight={showsRight} />
          </div>
          {where && (
            <div className="show__ticket">
              <Code where={where} />
              <p>
                <Address where={where} />
              </p>
            </div>
          )}
        </Scrolled>
      ) : summary.kind === 'texts' ? (
        <Written slug={slug} question={question.id} now={answered} labelledBy="now" />
      ) : (
        summary.kind !== 'files' && (
          <Scrolled className="tallies">
            <div className="tally">
              <Chart
                summary={summary}
                question={question}
                answered={answered}
                labelledBy="now"
                showsRight={showsRight}
              />
            </div>
          </Scrolled>
        )
      )}
    </>
  )
}

function State({ hidden, onShow }: { hidden: Hidden; onShow: () => void }): ReactNode {
  if (hidden === 'nobody') return <p className="show__state">{text.nobody}</p>
  const said = { chosen: text.hidden, few: text.few, written: text.writtenHidden }[hidden]
  return (
    <p className="show__state">
      <Icon name="hide" />
      <span>{said}</span>
      {hidden !== 'chosen' && (
        <button type="button" className="button" aria-keyshortcuts="R" onClick={onShow}>
          <Icon name="show" />
          {hidden === 'written' ? text.showWritten : text.show}
          <kbd className="keycap" aria-hidden="true">
            R
          </kbd>
        </button>
      )}
    </p>
  )
}

function Choices({ question, showsRight }: Pick<Asked, 'question'> & Pick<Props, 'showsRight'>) {
  const choices = choicesOf(question)
  const right = showsRight ? rightOptions(question) : []
  if (choices.length === 0) return null
  return (
    <ul className={choices.length > manyChoices ? 'show__options show__options--many' : 'show__options'}>
      {choices.map(({ id, label, format }) => (
        <li key={id}>
          <OnlyFormulas text={label} marks={format?.label} />
          {right.includes(id) && <RightOne />}
          {showsRight && question.type === 'matrix' && <RightOne is={rightInRow(question, id)} />}
        </li>
      ))}
    </ul>
  )
}
