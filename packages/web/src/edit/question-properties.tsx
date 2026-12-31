import {
  canScore,
  pointsOf,
  type Question,
  type QuestionTypeName,
  longestText,
  longestUnit,
  mostColumns,
  newOption,
  newRow,
  type Scale,
  scaleOf,
} from '@kaduforms/core'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import {
  CheckProperty,
  DateProperty,
  EitherProperty,
  NumberProperty,
  Pair,
  PickProperty,
  SelectProperty,
  TextProperty,
  TimeProperty,
} from './fields.tsx'
import { FileProperties } from './file-properties.tsx'
import { ids } from './ids.ts'
import {
  ByHand,
  DateKey,
  KeyChanged,
  NumberKey,
  ShareProperty,
  TextKey,
  useRightOfRows,
  useRightOptions,
  Worth,
  YesNoKey,
} from './key-properties.tsx'
import { ListProperty, OptionsProperty } from './options.tsx'

const text = messages.edit.properties.question
const quiz = messages.edit.quiz

type Of<Type extends QuestionTypeName> = Extract<Question, { type: Type }>
interface Props<Each> {
  question: Each
  /** Then it has its points and its right answer. */
  isScored: boolean
  /** `field` is where it was written, to undo at once what is written without a pause. */
  onChange: (changes: { [Name in keyof Each]?: Each[Name] | undefined }, field?: string) => void
}

/** What each type of question adds to the properties that all of them have. The ones that are not here add nothing. */
const own: { [Type in QuestionTypeName]?: (props: Props<Of<Type>>) => ReactNode } = {
  text: ({ question, isScored, onChange }) => (
    <>
      <EitherProperty
        id="multiline"
        label={text.answer}
        names={[text.oneLine, text.severalLines]}
        value={question.multiline ?? false}
        onChange={(isLong) => onChange({ multiline: isLong || undefined })}
      />
      {isScored && (
        <>
          <Worth question={question} />
          <TextKey question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <Pair help={text.lengthHelp}>
        <NumberProperty
          id="min-length"
          label={text.min}
          value={question.minLength}
          min={1}
          max={longestText}
          onChange={(value) => onChange({ minLength: value }, 'minLength')}
        />
        <NumberProperty
          id="max-length"
          label={text.max}
          value={question.maxLength}
          min={1}
          max={longestText}
          onChange={(value) => onChange({ maxLength: value }, 'maxLength')}
        />
      </Pair>
    </>
  ),
  number: ({ question, isScored, onChange }) => (
    <>
      {isScored && (
        <>
          <Worth question={question} />
          <NumberKey question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <Pair help={text.numberHelp}>
        <NumberProperty
          id="min"
          label={text.min}
          value={question.min}
          hasDecimals
          onChange={(value) => onChange({ min: value }, 'min')}
        />
        <NumberProperty
          id="max"
          label={text.max}
          value={question.max}
          hasDecimals
          onChange={(value) => onChange({ max: value }, 'max')}
        />
      </Pair>
      <TextProperty
        id="unit"
        label={text.unit}
        help={text.unitHelp}
        maxLength={longestUnit}
        value={question.unit}
        onChange={(unit) => onChange({ unit: unit || undefined }, 'unit')}
      />
      <NumberProperty
        id="decimals"
        label={text.decimals}
        help={text.decimalsHelp}
        value={question.decimals}
        min={0}
        max={6}
        onChange={(value) => onChange({ decimals: value }, 'decimals')}
      />
    </>
  ),
  date: ({ question, isScored, onChange }) => (
    <>
      {isScored && (
        <>
          <Worth question={question} />
          <DateKey question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <Pair help={text.dateHelp}>
        <DateProperty
          id="min"
          label={text.from}
          value={question.min}
          onChange={(value) => onChange({ min: value }, 'min')}
        />
        <DateProperty
          id="max"
          label={text.to}
          value={question.max}
          onChange={(value) => onChange({ max: value }, 'max')}
        />
      </Pair>
    </>
  ),
  'yes-no': ({ question, isScored }) =>
    isScored && (
      <>
        <Worth question={question} />
        <YesNoKey question={question} />
        <KeyChanged question={question} />
      </>
    ),
  choice: ({ question: { dropdown, shuffleOptions, ...question }, isScored, onChange }) => (
    <>
      {isScored && <Worth question={question} />}
      <ChoiceOptions
        question={question}
        areClosed={dropdown ?? false}
        isScored={isScored}
        onChange={onChange}
      />
      {isScored && <KeyChanged question={question} />}
      <ShuffleOptions isChecked={shuffleOptions} onChange={onChange} />
      <EitherProperty
        id="dropdown"
        label={text.show}
        names={[text.atSight, text.dropdown]}
        value={dropdown ?? false}
        onChange={(isClosed) => onChange({ dropdown: isClosed || undefined })}
      />
    </>
  ),
  choices: ({ question: { minChoices, maxChoices, shuffleOptions, ...question }, isScored, onChange }) => (
    <>
      {isScored && <Worth question={question} />}
      <ChoiceOptions question={question} isScored={isScored} onChange={onChange} />
      {isScored && (
        <>
          <ShareProperty question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <ShuffleOptions isChecked={shuffleOptions} onChange={onChange} />
      <Pair help={text.choicesHelp}>
        <NumberProperty
          id="min-choices"
          label={text.atLeast}
          value={minChoices}
          min={1}
          onChange={(value) => onChange({ minChoices: value }, 'minChoices')}
        />
        <NumberProperty
          id="max-choices"
          label={text.atMost}
          value={maxChoices}
          min={1}
          onChange={(value) => onChange({ maxChoices: value }, 'maxChoices')}
        />
      </Pair>
    </>
  ),
  rating: ({ question, onChange }) => {
    const scale = scaleOf(question)!
    const { last, symbol } = scale
    return (
      <>
        <SelectProperty
          id="levels"
          className="prop--short"
          label={text.levels}
          value={`${last}`}
          onChange={(value) => onChange({ levels: Number(value) })}
        >
          {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((levels) => (
            <option key={levels}>{levels}</option>
          ))}
        </SelectProperty>
        <PickProperty
          id="symbol"
          label={text.symbol}
          names={text.symbols}
          value={symbol}
          drawing={(name) =>
            name === 'number' ? '123' : [1, 2, 3].map((each) => <Icon key={each} name={name} />)
          }
          onChange={(value) => onChange({ symbol: value })}
        />
        <Ends scale={scale} onChange={onChange} />
      </>
    )
  },
  nps: ({ question, onChange }) => <Ends scale={scaleOf(question)!} onChange={onChange} />,
  matrix: ({ question, isScored, onChange }) => (
    <>
      {isScored && <Worth question={question} />}
      <Rows question={question} isScored={isScored} onChange={onChange} />
      {isScored && (
        <>
          <ShareProperty question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <ListProperty
        names={text.options}
        items={question.options}
        newItem={newOption}
        fieldOf={ids.option}
        help={text.columnsHelp(mostColumns)}
        most={mostColumns}
        onChange={(next, field) => onChange({ options: next }, field)}
      />
    </>
  ),
  ranking({ question, isScored, onChange }) {
    const { options, shuffleOptions = false } = question
    // The order in which they are written is the right one, so who answers sees them in another one.
    const isRight = isScored && pointsOf(question) > 0
    return (
      <>
        {isScored && <Worth question={question} />}
        <ListProperty
          names={isRight ? { ...text.options, title: quiz.ranking } : text.options}
          items={options}
          newItem={newOption}
          fieldOf={ids.option}
          help={isRight ? quiz.rankingHelp : shuffleOptions ? text.rankingShuffledHelp : text.rankingHelp}
          hasDescriptions
          onChange={(next, field) => onChange({ options: next }, field)}
        />
        {isScored && (
          <>
            <ShareProperty question={question} />
            <KeyChanged question={question} />
          </>
        )}
        {!isRight && <ShuffleOptions isChecked={shuffleOptions} onChange={onChange} />}
      </>
    )
  },
  time: ({ question, onChange }) => (
    <Pair help={text.timeHelp}>
      <TimeProperty
        id="min"
        label={text.from}
        value={question.min}
        onChange={(value) => onChange({ min: value }, 'min')}
      />
      <TimeProperty
        id="max"
        label={text.to}
        value={question.max}
        onChange={(value) => onChange({ max: value }, 'max')}
      />
    </Pair>
  ),
  identity: ({ question, onChange }) => (
    <CheckProperty
      label={text.passport}
      help={text.passportHelp}
      isChecked={question.passport ?? false}
      onChange={(isAccepted) => onChange({ passport: isAccepted || undefined })}
    />
  ),
  file: ({ question, isScored, onChange }) => (
    <>
      {isScored && (
        <>
          <Worth question={question} />
          <ByHand question={question} why={quiz.who.file} />
        </>
      )}
      <FileProperties question={question} onChange={onChange} />
    </>
  ),
}

interface ChoiceOptionsProps extends Omit<Props<Of<'choice' | 'choices'>>, 'onChange'> {
  areClosed?: boolean
  onChange: (changes: Pick<Of<'choice'>, 'options'>, field?: string) => void
}

function ChoiceOptions({ question, areClosed = false, isScored, onChange }: ChoiceOptionsProps) {
  const keyed = useRightOptions(question)
  return (
    <OptionsProperty
      question={question.id}
      options={question.options}
      areSeveral={question.type === 'choices'}
      areClosed={areClosed}
      keyed={isScored ? keyed : undefined}
      onChange={(options, field) => onChange({ options }, field)}
    />
  )
}

function Rows({ question, isScored, onChange }: Props<Of<'matrix'>>) {
  const keyed = useRightOfRows(question)
  return (
    <ListProperty
      names={text.rows}
      items={question.rows}
      newItem={newRow}
      fieldOf={ids.row}
      areLong
      {...(isScored && keyed)}
      onChange={(rows, field) => onChange({ rows }, field)}
    />
  )
}

interface EndsProps {
  scale: Scale
  onChange: (
    changes: { lowLabel?: string | undefined; highLabel?: string | undefined },
    field: string,
  ) => void
}

/** What the first and the last levels mean. */
function Ends({ scale: { first, last, lowLabel, highLabel }, onChange }: EndsProps) {
  return (
    <Pair help={text.endsHelp}>
      <TextProperty
        id="low-label"
        label={text.end(first)}
        value={lowLabel}
        onChange={(value) => onChange({ lowLabel: value || undefined }, 'lowLabel')}
      />
      <TextProperty
        id="high-label"
        label={text.end(last)}
        value={highLabel}
        onChange={(value) => onChange({ highLabel: value || undefined }, 'highLabel')}
      />
    </Pair>
  )
}

interface ShuffleProps {
  isChecked: boolean | undefined
  onChange: (changes: { shuffleOptions: true | undefined }) => void
}

const ShuffleOptions = ({ isChecked = false, onChange }: ShuffleProps) => (
  <CheckProperty
    label={text.shuffleOptions}
    help={text.shuffleOptionsHelp}
    isChecked={isChecked}
    onChange={(isShuffled) => onChange({ shuffleOptions: isShuffled || undefined })}
  />
)

/** TypeScript cannot know that the one that is found is the one of this question. */
export function OwnProperties(props: Omit<Props<Question>, 'isScored'>) {
  const { question } = props
  const { quiz: isQuiz = false } = useEditor().state.form
  const Own = own[question.type] as ((props: Props<Question>) => ReactNode) | undefined
  const isScored = isQuiz && canScore(question)
  const content = Own?.({ ...props, isScored })
  return content && <div className="props__own">{content}</div>
}
