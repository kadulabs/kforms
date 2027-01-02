import {
  formatNumber,
  isCalculated,
  neededFor,
  offeredFor,
  type Option,
  type Page,
  pointsOf,
  type Question,
  questionsOf,
  requiredIfOf,
  rowNameOf,
  type Scale,
  scaleOf,
} from '@kaduforms/core'
import { Fragment, type ReactNode } from 'react'
import { imageAddress } from '../fill/picture.tsx'
import { hoursOf } from '../fill/hours.ts'
import { LongText, RichText } from '../fill/rich-text.tsx'
import { isClosed, shapeOf } from '../fill/width.ts'
import { useLang, useWords } from '../words/reading-in.tsx'
import { instructionsOf, isShort, linesOf, rowsToWrite } from './instructions.ts'
import { PaperPicture } from './paper-picture.tsx'
import { Sentence, usePaperWords } from './sentence.tsx'
import { PaperDocuments, PaperVideo } from './sheet.tsx'

interface Props {
  /** All the ones of the form: to know its number, and the one of the question that it depends on. */
  pages: Page[]
  question: Question
  /** Of its title. */
  level: number
}

/** A question, with room to answer it by hand. */
export function Ask({ pages, question, level }: Props) {
  const words = useWords()
  const text = usePaperWords()
  const { label, format, help, moreHelp, required, image, video, documents } = question
  const points = pointsOf(question)
  const questions = questionsOf(pages)
  const number = questions.indexOf(question) + 1
  const numberOf = (id: string) => questions.findIndex((each) => each.id === id) + 1
  const needs = neededFor(pages, question.showIf)
  const requiredNeeds = neededFor(pages, requiredIfOf(question))
  const Title = `h${level}` as 'h2'
  const instructions = instructionsOf(question, number, numberOf, text, words).join(' ')
  const field = fieldOf(pages, question)
  return (
    <div className={`ask${isShort(question) ? ' ask--half' : ''}`}>
      {needs && (
        <p className="only-if">
          <Sentence {...needs} write={text.onlyIf} />
        </p>
      )}
      <Title className="ask__title">
        <span className="ask__number">{number}</span> <RichText text={label} marks={format?.label} />
        {required && (
          <>
            {'\u00a0'}
            <span aria-hidden="true">*</span>
            <span className="visually-hidden">({words.fill.required})</span>
          </>
        )}
        {points > 0 && (
          <>
            {' '}
            <span className="ask__points">
              {words.fill.points(formatNumber(points, words.language), points === 1)}
            </span>
          </>
        )}
      </Title>
      {help && <LongText className="ask__help" text={help} marks={format?.help} />}
      {/* Here there is nothing to open. */}
      {moreHelp && <LongText className="ask__help" text={moreHelp} marks={format?.moreHelp} />}
      {instructions && <p className="ask__help">{instructions}</p>}
      {requiredNeeds && (
        <p className="ask__help">
          <Sentence {...requiredNeeds} write={text.requiredIf} />
        </p>
      )}
      {image && <PaperPicture image={image} />}
      {video && <PaperVideo video={video} />}
      {documents && <PaperDocuments documents={documents} />}
      {field && <div className="ask__field">{field}</div>}
    </div>
  )
}

/** Where it is answered. Nothing for a file, that goes apart. */
function fieldOf(pages: Page[], question: Question): ReactNode {
  const scale = scaleOf(question)
  if (scale) return <HowMuch scale={scale} />
  switch (question.type) {
    case 'number':
      return <Amount unit={question.unit} />
    case 'date':
      return <Day />
    case 'time':
      return <Time />
    case 'yes-no':
      return <YesNo />
    case 'consent':
      return <Accept />
    case 'choice':
    case 'choices':
      return <Offered pages={pages} question={question} />
    case 'matrix':
      return <Agree question={question} />
    case 'table':
      return <ToFill question={question} />
    case 'schedule':
      return <EachWeek question={question} />
    case 'ranking':
      return (
        <ul className="in-order">
          {question.options.map(({ id, ...option }) => (
            <li key={id}>
              <span className="in-order__box" />
              <OptionText {...option} />
            </li>
          ))}
        </ul>
      )
    case 'file':
      return null
    default:
      return Array.from({ length: linesOf(question) }, (_, line) => <span key={line} className="write" />)
  }
}

function Amount({ unit }: { unit: string | undefined }) {
  const langOf = useLang()
  return (
    <div className="write__amount">
      <span className="write write--number" />
      {unit && <span lang={langOf(unit)}>{unit}</span>}
    </div>
  )
}

const Time = () => (
  <div className="write__time">
    <span className="write" />:<span className="write" />
  </div>
)

function Day() {
  const { date } = usePaperWords()
  return (
    <div className="write__date">
      {date.map(([part, name]) => (
        <span key={part} className={part === 'year' ? 'write__year' : undefined}>
          <span className="write" />
          {name}
        </span>
      ))}
    </div>
  )
}

function YesNo() {
  const { fill: text } = useWords()
  return (
    <ul className="marks marks--yes-no">
      {[text.yes, text.no].map((answer) => (
        <li key={answer}>
          <span className="mark" />
          <span>{answer}</span>
        </li>
      ))}
    </ul>
  )
}

const Accept = () => (
  <ul className="marks">
    <li>
      <span className="mark mark--box" />
      <span>{usePaperWords().accept}</span>
    </li>
  </ul>
)

const sizes = { short: '', medium: ' marks--medium', long: ' marks--long', images: ' marks--image' }
/** With more, they go down in columns, as in a list that unfolds. */
const many = 12

type WithOptions = Extract<Question, { type: 'choice' | 'choices' }>

/** The ones that only somebody can mark, below who. */
function Offered({ pages, question }: { pages: Page[]; question: WithOptions }) {
  const text = usePaperWords()
  const offered = offeredFor(pages, question)
  if (offered.every(({ needed }) => !needed)) return <Marks question={question} />
  return offered.map(({ needed, options }) => (
    <Fragment key={options[0]!.id}>
      {needed && (
        <p className="marks__if">
          <Sentence needed={[needed]} write={text.optionsIf} />
        </p>
      )}
      <Marks question={{ ...question, options }} />
    </Fragment>
  ))
}

/** In the order in which they were written: on paper they cannot be in another one for each person. */
function Marks({ question }: { question: WithOptions }) {
  const { options, type } = question
  const { options: size = 'short' } = shapeOf(question)
  const isLong = size === 'short' && (options.length > many || isClosed(question))
  const mark = <span className={`mark${type === 'choices' ? ' mark--box' : ''}`} />
  return (
    <ul className={`marks${isLong ? ' marks--many' : sizes[size]}`}>
      {options.map(({ id, image, asksWhich, label, ...option }) =>
        asksWhich ? (
          <li key={id} className="marks__other">
            {mark}
            <OptionText label={`${label.trim().replace(/:$/, '')}:`} {...option} />
            <span className="write" />
          </li>
        ) : size === 'images' ? (
          <li key={id}>
            {image && (
              <img
                src={imageAddress(image)}
                alt={image.alt?.trim() ?? ''}
                width={image.width}
                height={image.height}
              />
            )}
            <span>
              {mark}
              <OptionText label={label} {...option} />
            </span>
          </li>
        ) : (
          <li key={id}>
            {mark}
            <OptionText label={label} {...option} />
          </li>
        ),
      )}
    </ul>
  )
}

const OptionText = ({ label, description, format }: Pick<Option, 'label' | 'description' | 'format'>) => (
  <span>
    <RichText text={label} marks={format?.label} />
    {description && (
      <small>
        <RichText text={description} marks={format?.description} />
      </small>
    )}
  </span>
)

function HowMuch({ scale: { first, last, lowLabel, highLabel } }: { scale: Scale }) {
  const langOf = useLang()
  const levels = Array.from({ length: last - first + 1 }, (_, index) => first + index)
  return (
    <div className="how-much">
      <ol>
        {levels.map((level) => (
          <li key={level}>
            {level}
            <span className="mark" />
          </li>
        ))}
      </ol>
      {(lowLabel || highLabel) && (
        <p className="how-much__ends">
          <span lang={langOf(lowLabel)}>{lowLabel}</span>
          <span lang={langOf(highLabel)}>{highLabel}</span>
        </p>
      )}
    </div>
  )
}

function Agree({ question: { rows, options } }: { question: Extract<Question, { type: 'matrix' }> }) {
  const text = usePaperWords()
  const langOf = useLang()
  return (
    <table className="agree">
      <thead>
        <tr>
          <th scope="col">
            <span className="visually-hidden">{text.sentence}</span>
          </th>
          {options.map(({ id, label }) => (
            <th key={id} scope="col" lang={langOf(label)}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <th scope="row" lang={langOf(row.label)}>
              {row.label}
            </th>
            {options.map(({ id }) => (
              // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- It is blank: it is marked by hand.
              <td key={id}>
                <span className="mark" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The two days, and the hours of each week. */
function EachWeek({ question }: { question: Extract<Question, { type: 'schedule' }> }) {
  const words = useWords()
  const { from, to } = words.fill.schedule
  return (
    <>
      <div className="two-days">
        {[from, to].map((name) => (
          <div key={name}>
            <span>{name}</span>
            <Day />
          </div>
        ))}
      </div>
      <ToFill question={hoursOf(question, words)} />
    </>
  )
}

/** With its rows in blank. */
function ToFill({ question }: { question: Extract<Question, { type: 'table' }> }) {
  const { fill, language } = useWords()
  const langOf = useLang()
  const { columns } = question
  const rowName = rowNameOf(question, language)
  return (
    <table className="to-fill">
      <thead>
        <tr>
          <th scope="col">
            <span className="visually-hidden">{fill.rows.number}</span>
          </th>
          {columns.map((column) => (
            <th key={column.id} scope="col" className={`to-fill__${column.type}`}>
              <span lang={langOf(column.label)}>{column.label}</span>
              {'unit' in column && column.unit && <span lang={langOf(column.unit)}> ({column.unit})</span>}
              {column.required && !isCalculated(column) && '\u00a0*'}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rowsToWrite(question) }, (_, index) => (
          <tr key={index}>
            <th scope="row">
              <span className="visually-hidden">{fill.rows.name(rowName, index + 1)}</span>
              <span aria-hidden="true">{index + 1}</span>
            </th>
            {columns.map(({ id }) => (
              // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- It is blank: it is written by hand.
              <td key={id} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
