import {
  canCalculate,
  canScore,
  isCalculated,
  pointsOf,
  type Question,
  type QuestionTypeName,
  longestRowName,
  longestText,
  longestUnit,
  mostColumns,
  mostRows,
  newOption,
  newRow,
  type Scale,
  scaleOf,
} from '@kaduforms/core'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { CalculationProperty } from './calculation-property.tsx'
import { ColumnsProperty } from './columns-property.tsx'
import { useEditor } from './context.ts'
import {
  CheckProperty,
  EitherProperty,
  NumberProperty,
  Pair,
  PickProperty,
  SelectProperty,
  TextProperty,
} from './fields.tsx'
import { ExpectedProperty } from './expected-property.tsx'
import { FileProperties } from './file-properties.tsx'
import { ids } from './ids.ts'
import { ScheduleProperties } from './schedule-properties.tsx'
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
import { LimitsProperty } from './limit-properties.tsx'
import { OfferedOptions } from './offered-options.tsx'
import { ListProperty, OptionsProperty } from './options.tsx'
import { PatternProperty } from './pattern-property.tsx'
import { PlacesProperty } from './places-property.tsx'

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
      <PatternProperty question={question} onChange={(pattern, field) => onChange({ pattern }, field)} />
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
      <LimitsProperty question={question} />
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
  date: ({ question, isScored }) => (
    <>
      {isScored && (
        <>
          <Worth question={question} />
          <DateKey question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <LimitsProperty question={question} />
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
      <ExpectedProperty question={question} onChange={onChange} />
      <PlacesProperty question={question} onChange={(options, field) => onChange({ options }, field)} />
      <OfferedOptions question={question} onChange={onChange} />
      <ShuffleOptions isChecked={shuffleOptions} onChange={onChange} />
      <ShowOptions isClosed={dropdown} onChange={onChange} />
    </>
  ),
  choices: ({
    question: { minChoices, maxChoices, shuffleOptions, dropdown, ...question },
    isScored,
    onChange,
  }) => (
    <>
      {isScored && <Worth question={question} />}
      <ChoiceOptions
        question={question}
        areClosed={dropdown ?? false}
        isScored={isScored}
        onChange={onChange}
      />
      {isScored && (
        <>
          <ShareProperty question={question} />
          <KeyChanged question={question} />
        </>
      )}
      <ExpectedProperty question={question} onChange={onChange} />
      <PlacesProperty question={question} onChange={(options, field) => onChange({ options }, field)} />
      <OfferedOptions question={question} onChange={onChange} />
      <ShuffleOptions isChecked={shuffleOptions} onChange={onChange} />
      <ShowOptions isClosed={dropdown} onChange={onChange} />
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
  time: ({ question }) => <LimitsProperty question={question} />,
  schedule: ScheduleProperties,
  table: ({ question, onChange }) => (
    <>
      <ColumnsProperty table={question} onChange={(columns, field) => onChange({ columns }, field)} />
      <TextProperty
        id="row-name"
        label={text.table.rowName}
        help={text.table.rowNameHelp}
        maxLength={longestRowName}
        value={question.rowName}
        onChange={(rowName) => onChange({ rowName: rowName || undefined }, 'rowName')}
      />
      <Pair help={text.table.rowsHelp(mostRows)}>
        <NumberProperty
          id="min-rows"
          label={text.table.least}
          value={question.minRows}
          min={1}
          max={mostRows}
          onChange={(value) => onChange({ minRows: value }, 'minRows')}
        />
        <NumberProperty
          id="max-rows"
          label={text.table.most}
          value={question.maxRows}
          min={1}
          max={mostRows}
          onChange={(value) => onChange({ maxRows: value }, 'maxRows')}
        />
      </Pair>
    </>
  ),
  email: ({ question, onChange }) => (
    <PatternProperty
      question={question}
      onChange={(pattern, field) => onChange({ pattern: pattern as typeof question.pattern }, field)}
    />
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

interface ShowProps {
  isClosed: boolean | undefined
  onChange: (changes: { dropdown: true | undefined }) => void
}

/** All at once, or in a list where they are looked for. */
const ShowOptions = ({ isClosed = false, onChange }: ShowProps) => (
  <EitherProperty
    id="dropdown"
    label={text.show}
    names={[text.atSight, text.dropdown]}
    value={isClosed}
    onChange={(areClosed) => onChange({ dropdown: areClosed || undefined })}
  />
)

const ShuffleOptions = ({ isChecked = false, onChange }: ShuffleProps) => (
  <CheckProperty
    label={text.shuffleOptions}
    help={text.shuffleOptionsHelp}
    isChecked={isChecked}
    onChange={(isShuffled) => onChange({ shuffleOptions: isShuffled || undefined })}
  />
)

/** TypeScript cannot know that the one that is found is the one of this question. */
export function OwnProperties({
  isOfTeam,
  ...props
}: Omit<Props<Question>, 'isScored'> & { isOfTeam: boolean }) {
  const { question } = props
  const { quiz: isQuiz = false } = useEditor().state.form
  const Own = own[question.type] as ((props: Props<Question>) => ReactNode) | undefined
  const isScored = isQuiz && !isOfTeam && canScore(question)
  // Of a text that is calculated there is nothing else to say.
  const content = (question.type !== 'text' || !isCalculated(question)) && Own?.({ ...props, isScored })
  return (
    (content || canCalculate(question)) && (
      <div className="props__own">
        <CalculationProperty question={question} />
        {content}
      </div>
    )
  )
}
