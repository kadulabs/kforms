import type { Question, QuestionTypeName } from '@kforms/core'
import { longestText, mostColumns, newOption, newRow, type Scale, scaleOf } from '@kforms/core'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import {
  CheckProperty,
  DateProperty,
  EitherProperty,
  NumberProperty,
  Pair,
  PickProperty,
  SelectProperty,
  TextProperty,
} from './fields.tsx'
import { FileProperties } from './file-properties.tsx'
import { ids } from './ids.ts'
import { ListProperty, OptionsProperty } from './options.tsx'

const text = messages.edit.properties.question

type Of<Type extends QuestionTypeName> = Extract<Question, { type: Type }>
interface Props<Each> {
  question: Each
  /** `field` is where it was written, to undo at once what is written without a pause. */
  onChange: (changes: { [Name in keyof Each]?: Each[Name] | undefined }, field?: string) => void
}

/** What each type of question adds to the properties that all of them have. The ones that are not here add nothing. */
const own: { [Type in QuestionTypeName]?: (props: Props<Of<Type>>) => ReactNode } = {
  text: ({ question: { multiline, minLength, maxLength }, onChange }) => (
    <>
      <EitherProperty
        id="multiline"
        label={text.answer}
        names={[text.oneLine, text.severalLines]}
        value={multiline ?? false}
        onChange={(isLong) => onChange({ multiline: isLong || undefined })}
      />
      <Pair help={text.lengthHelp}>
        <NumberProperty
          id="min-length"
          label={text.min}
          value={minLength}
          min={1}
          max={longestText}
          onChange={(value) => onChange({ minLength: value }, 'minLength')}
        />
        <NumberProperty
          id="max-length"
          label={text.max}
          value={maxLength}
          min={1}
          max={longestText}
          onChange={(value) => onChange({ maxLength: value }, 'maxLength')}
        />
      </Pair>
    </>
  ),
  number: ({ question: { min, max, decimals }, onChange }) => (
    <>
      <Pair help={text.numberHelp}>
        <NumberProperty
          id="min"
          label={text.min}
          value={min}
          hasDecimals
          onChange={(value) => onChange({ min: value }, 'min')}
        />
        <NumberProperty
          id="max"
          label={text.max}
          value={max}
          hasDecimals
          onChange={(value) => onChange({ max: value }, 'max')}
        />
      </Pair>
      <NumberProperty
        id="decimals"
        label={text.decimals}
        help={text.decimalsHelp}
        value={decimals}
        min={0}
        max={6}
        onChange={(value) => onChange({ decimals: value }, 'decimals')}
      />
    </>
  ),
  date: ({ question: { min, max }, onChange }) => (
    <Pair help={text.dateHelp}>
      <DateProperty
        id="min"
        label={text.from}
        value={min}
        onChange={(value) => onChange({ min: value }, 'min')}
      />
      <DateProperty
        id="max"
        label={text.to}
        value={max}
        onChange={(value) => onChange({ max: value }, 'max')}
      />
    </Pair>
  ),
  choice: ({ question: { id, options, dropdown, shuffleOptions }, onChange }) => (
    <>
      <OptionsProperty
        question={id}
        options={options}
        areClosed={dropdown ?? false}
        onChange={(next, field) => onChange({ options: next }, field)}
      />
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
  choices: ({ question: { id, options, minChoices, maxChoices, shuffleOptions }, onChange }) => (
    <>
      <OptionsProperty
        question={id}
        options={options}
        areSeveral
        onChange={(next, field) => onChange({ options: next }, field)}
      />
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
  matrix: ({ question: { rows, options }, onChange }) => (
    <>
      <ListProperty
        names={text.rows}
        items={rows}
        newItem={newRow}
        fieldOf={ids.row}
        areLong
        onChange={(next, field) => onChange({ rows: next }, field)}
      />
      <ListProperty
        names={text.options}
        items={options}
        newItem={newOption}
        fieldOf={ids.option}
        help={text.columnsHelp(mostColumns)}
        most={mostColumns}
        onChange={(next, field) => onChange({ options: next }, field)}
      />
    </>
  ),
  ranking: ({ question: { options, shuffleOptions }, onChange }) => (
    <>
      <ListProperty
        names={text.options}
        items={options}
        newItem={newOption}
        fieldOf={ids.option}
        help={shuffleOptions ? text.rankingShuffledHelp : text.rankingHelp}
        hasDescriptions
        onChange={(next, field) => onChange({ options: next }, field)}
      />
      <ShuffleOptions isChecked={shuffleOptions} onChange={onChange} />
    </>
  ),
  file: (props) => <FileProperties {...props} />,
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
export function OwnProperties(props: Props<Question>) {
  const Own = own[props.question.type] as ((props: Props<Question>) => ReactNode) | undefined
  return Own && <div className="props__own">{Own(props)}</div>
}

const limits = ['min', 'max', 'minLength', 'maxLength', 'minChoices', 'maxChoices']
/** Then it can have its own message, for when somebody passes it. */
export const hasLimits = (question: Question) => limits.some((name) => Object.hasOwn(question, name))
