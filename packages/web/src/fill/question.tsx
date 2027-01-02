import {
  type Answer,
  answerLines,
  type AnswerProblem,
  calculationOf,
  checkAnswer,
  formatNumber,
  isCalculated,
  lengthOf,
  pointsOf,
  type Option,
  type OptionImage,
  problemText,
  proposalOf,
  type Question,
  scaleOf,
} from '@kaduforms/core'
import { type ReactNode, useState } from 'react'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { altOf } from './alt.ts'
import { Files } from './files.tsx'
import { Handouts } from './handouts.tsx'
import { Levels } from './levels.tsx'
import { Matrix } from './matrix.tsx'
import { MoreHelp } from './more-help.tsx'
import { OptionPicture, Picture } from './picture.tsx'
import { Finder } from './finder.tsx'
import { AskedNote } from './correction.tsx'
import { LongText, RichText } from './rich-text.tsx'
import { VideoFigure } from './video.tsx'
import { Ranking } from './ranking.tsx'
import { Rows } from './rows.tsx'
import { Schedule } from './schedule.tsx'
import { Terms } from './terms.tsx'
import { isTaken, PlacesLeft, usePlacesLeft } from './places-left.tsx'
import { asTyped, asWritten, proposedIn, toValue } from './written.ts'
import { isClearable, isGroup, isSearched, type OptionSize, shapeOf, type Line } from './width.ts'

export const fieldId = (question: Pick<Question, 'id'>) => `question-${question.id}`

interface Props {
  question: Question
  /** What there is in the field, as `Written` keeps it. */
  value: unknown
  /** What is wrong, when it is time to say it. */
  problem: AnswerProblem | undefined
  onChange: (value: unknown) => void
  /** The focus is no longer in any of its fields. */
  onLeave: () => void
  /** The voice is saying it. */
  isAloud?: boolean
  /** It has just appeared. */
  isNew?: boolean
  /** Where it goes, if what there is in the page changes with what is answered. */
  line?: Line | undefined
  /** Only to see it, in the editor. */
  isSample?: boolean
  /** Under its field. */
  note?: ReactNode
  /** Who reviews what was sent asks to correct it, and says why. */
  asked?: string | undefined
}

/** A question with its field, its help and its error. */
export const QuestionField = (props: Props) =>
  props.question.type === 'consent' ? <Consent {...props} /> : <AnyQuestion {...props} />

function AnyQuestion(props: Props) {
  const { fill: text, language } = useWords()
  const {
    question,
    value,
    problem,
    onChange,
    onLeave,
    isAloud,
    isNew,
    line,
    isSample = false,
    note,
    asked,
  } = props
  const id = fieldId(question)
  const { width, options, isHelpBeside } = shapeOf(question)
  const scale = scaleOf(question)
  const points = pointsOf(question)
  const hasOptions = isGroup(question)
  const isFixed = isCalculated(question)
  const isProposed = calculationOf(question) !== undefined && !isFixed
  // What is wrong is said in its line.
  const isInAFile = question.type === 'file' && problem?.code === 'wrong-kind'
  const describedBy =
    [
      asked && `${id}-asked`,
      question.help && `${id}-help`,
      question.image && altOf(question.image) && `${id}-image`,
      question.type === 'number' && question.unit && !isFixed && `${id}-unit`,
      isProposed && `${id}-proposal`,
      problem && !isInAFile && `${id}-error`,
    ]
      .filter(Boolean)
      .join(' ') || undefined
  const classes = [
    'question',
    `question--${width}`,
    question.type === 'number' && 'question--number',
    hasOptions && 'question--options',
    isHelpBeside && 'question--help-beside',
    isClearable(question) && 'question--clearable',
    problem && 'question--error',
    isAloud && 'question--aloud',
    isNew && 'question--new',
    asked && 'question--asked',
    line && `question--${line}`,
    points > 0 && 'question--worth',
    // Then it is not the option what is wrong.
    isWhichWrong(props) && 'question--which-error',
  ]
  const label = (
    <>
      <RichText text={question.label} marks={question.format?.label} />
      {question.required && !isFixed && (
        <>
          <Asterisk />
          {/* A group cannot say it in another way. A field says it by itself. */}
          {hasOptions && <span className="visually-hidden">({text.required})</span>}
        </>
      )}
      {points > 0 && (
        <>
          {' '}
          <span className="question__points">
            {text.points(formatNumber(points, language), points === 1)}
          </span>
        </>
      )}
    </>
  )
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      inert={isSample}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) onLeave()
      }}
      {...(hasOptions && {
        role: 'group',
        'aria-labelledby': `${id}-label`,
        'aria-describedby': describedBy,
      })}
    >
      {hasOptions ? (
        <p className="question__label" id={`${id}-label`}>
          {label}
        </p>
      ) : (
        <label className="question__label" htmlFor={id}>
          {label}
        </label>
      )}
      {question.help && (
        <LongText
          className="question__help"
          id={`${id}-help`}
          text={question.help}
          marks={question.format?.help}
        />
      )}
      <MoreHelp
        part={question.id}
        name={question.label}
        text={question.moreHelp}
        marks={question.format?.moreHelp}
      />
      {asked && <AskedNote id={`${id}-asked`} why={asked} />}
      <div className="question__field">
        {question.image && <Picture image={question.image} id={`${id}-image`} />}
        {question.video && <VideoFigure video={question.video} />}
        {question.documents && <Handouts documents={question.documents} />}
        {scale ? (
          <Levels scale={scale} id={id} value={value} onChange={onChange} />
        ) : question.type === 'matrix' ? (
          <Matrix question={question} id={id} value={value} problem={problem} onChange={onChange} />
        ) : question.type === 'ranking' ? (
          <Ranking question={question} id={id} value={value} onChange={onChange} />
        ) : question.type === 'table' ? (
          <Rows question={question} id={id} value={value} problem={problem} onChange={onChange}>
            {(cell) => <Field {...props} {...cell} />}
          </Rows>
        ) : question.type === 'schedule' ? (
          <Schedule question={question} id={id} value={value} problem={problem} onChange={onChange}>
            {(cell) => <Field {...props} {...cell} />}
          </Schedule>
        ) : question.type === 'file' ? (
          <Files
            question={question}
            id={id}
            value={value}
            isWrong={Boolean(problem) && !isInAFile}
            describedBy={describedBy}
            onChange={onChange}
          />
        ) : hasOptions ? (
          <Options {...props} id={id} size={options} />
        ) : isProposed ? (
          <Proposed {...props} id={id} describedBy={describedBy} />
        ) : (
          <Field {...props} id={id} describedBy={describedBy} />
        )}
        {problem && !isInAFile && <Wrong problem={problem} question={question} />}
        {note}
      </div>
      {question.type === 'text' && question.multiline && question.maxLength !== undefined && !isFixed && (
        <p className="question__count">
          {text.left(question.maxLength - lengthOf(asText(value)), question.maxLength)}
        </p>
      )}
      {isClearable(question) && value !== null && value !== undefined && (
        <button type="button" className="link-button question__clear" onClick={() => onChange(null)}>
          {text.clear}
        </button>
      )}
    </div>
  )
}

const Asterisk = () => (
  <>
    {'\u00a0'}
    <span className="question__required" aria-hidden="true">
      *
    </span>
  </>
)

function Wrong({ problem, question }: { problem: AnswerProblem; question: Question }) {
  const { fill: text, language } = useWords()
  return (
    <p className="question__error" id={`${fieldId(question)}-error`}>
      <Icon name="alert" />
      <span>
        <span className="visually-hidden">{text.error}</span> {problemText(problem, question, language)}
      </span>
    </p>
  )
}

/** What is accepted goes first, as it is read, and then the box. It is never checked by itself. */
function Consent(props: Props) {
  const { question, value, problem, onChange, onLeave, isAloud, isNew, line, isSample, note, asked } = props
  const { label, help, moreHelp, format, image, video, documents, required = false } = question
  const id = fieldId(question)
  const describedBy = [
    asked && `${id}-asked`,
    help && `${id}-help`,
    image && altOf(image) && `${id}-image`,
    problem && `${id}-error`,
  ]
  const classes = [
    'question question--full question--consent',
    problem && 'question--error',
    isAloud && 'question--aloud',
    isNew && 'question--new',
    asked && 'question--asked',
    line && `question--${line}`,
  ]
  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      inert={isSample}
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) onLeave()
      }}
    >
      {asked && <AskedNote id={`${id}-asked`} why={asked} />}
      {help && <Terms text={help} marks={format?.help} id={`${id}-help`} />}
      <MoreHelp part={question.id} name={label} text={moreHelp} marks={format?.moreHelp} />
      <div className="question__field">
        {image && <Picture image={image} id={`${id}-image`} />}
        {video && <VideoFigure video={video} />}
        {documents && <Handouts documents={documents} />}
        <label className="option">
          <input
            className="option__mark"
            type="checkbox"
            id={id}
            checked={value === true}
            required={required}
            aria-describedby={describedBy.filter(Boolean).join(' ') || undefined}
            aria-invalid={problem ? true : undefined}
            onChange={({ target }) => onChange(target.checked || null)}
          />
          <span>
            <RichText text={label} marks={format?.label} />
            {required && <Asterisk />}
          </span>
        </label>
        {problem && <Wrong problem={problem} question={question} />}
        {note}
      </div>
    </div>
  )
}

/** «Other» is chosen, but without saying which one. */
const isWhichWrong = ({ question, problem }: Props) =>
  'options' in question && (problem?.code === 'missing-text' || problem?.code === 'too-long')

const asText = (value: unknown) => (typeof value === 'string' ? value : '')

/** What comes out with what has been answered. Who uses a screen reader hears it each time that it changes. */
function Calculated({ question, id, describedBy }: FieldProps) {
  const { fill: text, language } = useWords()
  const answer = calculationOf(question)?.result?.answer
  const isBlank = answer === undefined
  return (
    <output
      id={id}
      className={`question__result${isBlank ? ' question__result--blank' : ''}`}
      // To go to it when what comes out cannot be sent.
      tabIndex={-1}
      aria-describedby={describedBy}
    >
      {isBlank ? text.calculated : answerLines(question, answer as Answer, language).join('\n')}
    </output>
  )
}

/** What comes out is in the field as if somebody had written it, until they write another thing. Blank, it comes back. */
function Proposed(props: FieldProps) {
  const { fill: text, language } = useWords()
  const { question, value, id, onChange } = props
  const [isErased, setIsErased] = useState(false)
  const proposal = proposalOf(question)
  const own = asText(value)
  const isOwn = own.trim() !== ''
  const calculated = proposal === undefined ? '' : answerLines(question, proposal, language).join(' ')
  const isChanged =
    isOwn && proposal !== undefined && checkAnswer(question, toValue(question, own)).answer !== proposal
  return (
    <div
      className="proposed"
      onBlur={() => {
        setIsErased(false)
        // The same thing is not another one: it goes on changing with the other answers.
        if (isOwn && proposal !== undefined && !isChanged) onChange('')
      }}
    >
      <Field
        {...props}
        value={isOwn || isErased ? own : proposedIn(question)}
        onChange={(next) => {
          setIsErased(asText(next).trim() === '')
          onChange(next)
        }}
      />
      <p className="proposed__note" id={`${id}-proposal`}>
        {isChanged ? (
          <>
            <span>{text.proposal(calculated)}</span>
            <button
              type="button"
              className="link-button"
              aria-label={`${text.takeProposal}: ${calculated}`}
              onClick={() => {
                // The button is going to go.
                document.getElementById(id)?.focus()
                onChange('')
              }}
            >
              {text.takeProposal}
            </button>
          </>
        ) : (
          text.proposed
        )}
      </p>
    </div>
  )
}

interface FieldProps extends Props {
  id: string
  describedBy: string | undefined
}

function Field(props: FieldProps) {
  const { fill: text, decimalSign } = useWords()
  const langOf = useLang()
  const placesLeft = usePlacesLeft()
  const { question, value, problem, onChange, id, describedBy } = props
  const common = {
    id,
    'aria-describedby': describedBy,
    'aria-invalid': problem && !isWhichWrong(props) ? true : undefined,
    required: question.required,
  }
  if (isCalculated(question)) return <Calculated {...props} />
  const written = asText(value)
  const input = {
    ...common,
    className: 'input',
    value: written,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  }
  const finder = {
    id,
    label: question.label,
    describedBy,
    isRequired: question.required,
    isInvalid: common['aria-invalid'] === true,
    isOnce: 'expected' in question && question.expected === 'once',
  }
  switch (question.type) {
    case 'text':
      return question.multiline ? (
        <textarea {...input} rows={2} />
      ) : (
        <input
          {...input}
          type="text"
          {...(question.pattern?.rule === 'digits' && { inputMode: 'numeric' })}
        />
      )
    case 'number': {
      // Not `type="number"`: the wheel of the mouse changes it, and what it does not understand is lost.
      const amount = (
        <input
          {...input}
          value={asTyped(written, question.decimals, decimalSign)}
          onChange={({ target }) => onChange(asWritten(target.value, decimalSign))}
          type="text"
          inputMode={question.decimals ? 'decimal' : 'numeric'}
          autoComplete="off"
        />
      )
      if (!question.unit) return amount
      return (
        <span className="amount">
          {amount}
          <span id={`${id}-unit`} lang={langOf(question.unit)}>
            {question.unit}
          </span>
        </span>
      )
    }
    case 'email':
      return <input {...input} type="email" autoComplete="email" />
    case 'phone':
      return <input {...input} type="tel" autoComplete="tel" />
    case 'web':
      // Not `type="url"`: nobody has to write how it begins.
      return <input {...input} type="text" inputMode="url" autoCapitalize="none" spellCheck={false} />
    case 'postcode':
      return <input {...input} type="text" inputMode="numeric" autoComplete="postal-code" />
    case 'identity':
    case 'iban':
      return (
        <input {...input} type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      )
    case 'date':
    case 'time':
      return <PickedField {...common} type={question.type} value={written} onChange={onChange} />
    case 'choices': {
      const chosen = asChoices(value)
      const change = choosing(question.options, chosen, onChange)
      return (
        <>
          <Finder
            {...finder}
            options={question.options}
            chosen={chosen.map(({ option }) => option)}
            isSeveral
            onChoose={(option) => option !== undefined && change(option, { option })}
            onDrop={(option) => change(option, undefined)}
          />
          {chosen.map((each) => (
            <Which
              {...props}
              key={each.option}
              options={question.options}
              chosen={each}
              onChange={(next) => change(each.option, next as Chosen)}
            />
          ))}
        </>
      )
    }
    case 'choice': {
      const chosen = asChoice(value)
      if (isSearched(question))
        return (
          <>
            <Finder
              {...finder}
              options={question.options}
              chosen={chosen ? [chosen.option] : []}
              isSeveral={false}
              onChoose={(option) => onChange(option === undefined ? null : { option })}
              onDrop={() => onChange(null)}
            />
            <Which {...props} options={question.options} chosen={chosen} />
          </>
        )
      return (
        <>
          <select
            {...common}
            className="input"
            value={chosen?.option ?? ''}
            onChange={({ target }) => onChange(target.value === '' ? null : { option: target.value })}
          >
            <option value="">{text.chooseOne}</option>
            {question.options.map((option) => (
              <option
                key={option.id}
                value={option.id}
                lang={langOf(option.label)}
                disabled={isTaken(option) && chosen?.option !== option.id}
              >
                {option.places === undefined
                  ? option.label
                  : `${option.label} (${placesLeft({ places: option.places, isOnce: question.expected === 'once' })})`}
              </option>
            ))}
          </select>
          <Which {...props} options={question.options} chosen={chosen} />
        </>
      )
    }
    default:
      return null
  }
}

/** The browser says that a date or a time is blank when it is half written. It would be lost without saying it. */
function PickedField({
  value,
  onChange,
  ...common
}: { type: 'date' | 'time'; value: string; onChange: (value: string) => void } & Record<string, unknown>) {
  const read = ({ target }: { target: HTMLInputElement }) => {
    const next = target.validity.badInput ? '?' : target.value
    if (next !== value) onChange(next)
  }
  return (
    <input
      {...common}
      className="input"
      // The browser keeps what is half written: with `value`, React would take it away.
      defaultValue={value}
      onChange={read}
      onBlur={read}
    />
  )
}

type Chosen = { option: string; text?: string }
const asChoice = (value: unknown): Chosen | undefined =>
  value !== null && typeof value === 'object' && 'option' in value ? (value as Chosen) : undefined
const asChoices = (value: unknown): Chosen[] =>
  Array.isArray(value) ? value.flatMap((each) => asChoice(each) ?? []) : []

/** To add one of them, to change what is written in it, or to take it away. */
function choosing(options: Option[], chosen: Chosen[], onChange: (value: unknown) => void) {
  const alone = new Set(options.filter(({ above }) => above).map(({ id }) => id))
  return (option: string, next: Chosen | undefined) => {
    // «None of the above» takes away the others, and any of them takes it away.
    const left = chosen.filter(
      (each) => each.option === option || !(next && (alone.has(option) || alone.has(each.option))),
    )
    const isThere = left.some((each) => each.option === option)
    onChange(
      isThere
        ? left.flatMap((each) => (each.option === option ? (next ?? []) : each))
        : [...left, ...(next ? [next] : [])],
    )
  }
}

/** All the options are seen, with a mark in each one. */
function Options(props: Props & { id: string; size: OptionSize | undefined }) {
  const { fill: text } = useWords()
  const { question, value, onChange, id, size } = props
  if (question.type === 'yes-no')
    return (
      <div className="options options--yes-no">
        {[true, false].map((each, index) => (
          <Mark
            key={`${each}`}
            type="radio"
            name={id}
            // The summary of the errors goes to the first one.
            id={index === 0 ? id : `${id}-no`}
            label={each ? text.yes : text.no}
            checked={value === each}
            onChange={() => onChange(each)}
          />
        ))}
      </div>
    )
  if (question.type === 'choice') {
    const chosen = asChoice(value)
    const first = firstOf(question.options)
    return (
      <div className={`options options--${size}`}>
        {question.options.map((option) => (
          <Mark
            key={option.id}
            type="radio"
            name={id}
            id={option === first ? id : `${id}-${option.id}`}
            label={option.label}
            description={option.description}
            format={option.format}
            image={size === 'images' ? (option.image ?? null) : undefined}
            places={option.places}
            isOnce={question.expected === 'once'}
            checked={chosen?.option === option.id}
            onChange={() => onChange({ option: option.id })}
          />
        ))}
        <Which {...props} options={question.options} chosen={chosen} />
      </div>
    )
  }
  if (question.type !== 'choices') return null
  const chosen = asChoices(value)
  const change = choosing(question.options, chosen, onChange)
  const first = firstOf(question.options)
  return (
    <div className={`options options--${size}`}>
      {question.options.map((option) => (
        <Mark
          key={option.id}
          type="checkbox"
          name={id}
          id={option === first ? id : `${id}-${option.id}`}
          label={option.label}
          description={option.description}
          format={option.format}
          image={size === 'images' ? (option.image ?? null) : undefined}
          places={option.places}
          isOnce={question.expected === 'once'}
          isAlone={Boolean(option.above)}
          checked={chosen.some((each) => each.option === option.id)}
          onChange={(checked) => change(option.id, checked ? { option: option.id } : undefined)}
        />
      ))}
      {chosen.map((each) => (
        <Which
          {...props}
          key={each.option}
          options={question.options}
          chosen={each}
          onChange={(next) => change(each.option, next as Chosen)}
        />
      ))}
    </div>
  )
}

/** The one where the summary of the errors goes: one that can be chosen, if there is any. */
const firstOf = (options: Option[]) => options.find((option) => !isTaken(option)) ?? options[0]

/** One of the options, with its mark. All of it can be pressed. */
export function Mark({
  label,
  description,
  format,
  image,
  places,
  isOnce = false,
  isAlone = false,
  onChange,
  ...input
}: {
  type: 'radio' | 'checkbox'
  name: string
  id: string
  label: string
  description?: string | undefined
  format?: Option['format']
  /** `null` if it has none, but the others do. */
  image?: OptionImage | null | undefined
  /** How many people still can choose it, if it has a limit. */
  places?: number | undefined
  /** Only one submission is awaited of each option. */
  isOnce?: boolean
  /** The others are no longer checked when it is. */
  isAlone?: boolean
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const { fill: text } = useWords()
  return (
    <label className={image === undefined ? 'option' : 'option option--image'}>
      <input
        {...input}
        className="option__mark"
        // Who had chosen it can leave it.
        disabled={places === 0 && !input.checked}
        onChange={({ target }) => onChange(target.checked)}
      />
      <span className="option__text">
        <span className={`option__name${format?.label ? ' option__name--rich' : ''}`} data-name={label}>
          <RichText text={label} marks={format?.label} />
        </span>
        {description && (
          <span className="option__description">
            <RichText text={description} marks={format?.description} />
          </span>
        )}
        {places !== undefined && <PlacesLeft places={places} isOnce={isOnce} />}
        {isAlone && <span className="visually-hidden">{text.alone}</span>}
      </span>
      {/* It is seen first, and read after the name. */}
      {image !== undefined && <OptionPicture image={image ?? undefined} />}
    </label>
  )
}

/** For «other»: the field to write which one. */
function Which(props: Props & { options: Option[]; chosen: Chosen | undefined; id: string }) {
  const { fill: text } = useWords()
  const langOf = useLang()
  const { options, chosen, onChange, id } = props
  const option = options.find((each) => each.id === chosen?.option)
  if (!option?.asksWhich) return null
  return (
    <div className="which">
      <label className="which__label" htmlFor={`${id}-${option.id}-which`}>
        <span lang={langOf(option.label)}>{option.label}</span>: {text.which.toLowerCase()}
      </label>
      <input
        className="input"
        id={`${id}-${option.id}-which`}
        type="text"
        required
        aria-invalid={isWhichWrong(props) ? true : undefined}
        aria-describedby={isWhichWrong(props) ? `${id}-error` : undefined}
        value={chosen?.text ?? ''}
        onChange={({ target }) => onChange({ option: option.id, text: target.value })}
      />
    </div>
  )
}
