import {
  type Answer,
  answerLines,
  calculate,
  checkAnswer,
  type FunctionName,
  kindInFormula,
  longestFormula,
  newForm,
  type Question,
  questionsIn,
} from '@kaduforms/core'
import { type ReactNode, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { QuestionField } from '../fill/question.tsx'
import { useToday } from '../fill/use-today.ts'
import { toValues, type Written } from '../fill/written.ts'
import { messages } from '../messages.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { described, Property } from './fields.tsx'
import { type FormulaNames, functionGroups, insideOf } from './formula-names.ts'
import { nameOf } from './names.ts'

const text = messages.edit.calculation

/** What can be in a formula, and what they are if there are several kinds of them. */
export interface Sources {
  title?: string
  questions: Question[]
}

interface Props {
  /** Of the field. */
  id: string
  /** What comes out is for it: a question, or a column of a table as if it was one. */
  result: Question
  /** As it is kept. */
  formula: string
  names: FormulaNames
  help: string
  /** What is wrong in it. */
  problem: string | undefined
  /** What is offered to be added. */
  sources: Sources[]
  /** All the ones that can be written, to try it. If two have the same identifier, the first one counts. */
  all: Question[]
  /** `field`, if it has been written without doing another thing: then it is undone at once. */
  onChange: (formula: string, field?: string) => void
  /** What goes between the formula and what helps to write it. */
  children?: ReactNode
  /** What is said in another way in a column. */
  words?: { add: string; noQuestions: string }
}

/**
 * How long somebody has to stop for what is half written to be wrong. It does not say it before, when they leave the field: it
 * would move what they are pressing to add it.
 */
const aPause = 1500

/** A formula, as in a spreadsheet, with what can be added to it and something to try it. */
export function CalculationField(props: Props) {
  const { id, result, formula, names, help, problem: found, sources, all, onChange, children } = props
  const { words = text } = props
  const field = useRef<HTMLTextAreaElement>(null)
  /** Where a piece is added. Until somebody goes there, at the end. */
  const place = useRef<[start: number, end: number]>(undefined)
  const [typed, setTyped] = useState<string>()
  const [isWriting, setIsWriting] = useState(false)
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined)

  // As it is being written, while it is still what there is in the form: it can be undone, or changed by somebody else.
  const shown = typed !== undefined && names.kept(typed) === formula ? typed : names.shown(formula)
  const change = (next: string, within?: string) => {
    setTyped(next)
    onChange(names.kept(next).slice(0, longestFormula), within)
  }
  const problem = isWriting ? undefined : found
  /** Around what is chosen, if there is something and it goes inside. */
  const insert = (start: string, end = '') => {
    const [from, to] = place.current ?? [shown.length, shown.length]
    const inside = end ? shown.slice(from, to) : ''
    flushSync(() => change(`${shown.slice(0, from)}${start}${inside}${end}${shown.slice(to)}`))
    const { current } = field
    current!.focus()
    const caret = from + start.length + inside.length
    current!.setSelectionRange(caret, caret)
    place.current = [caret, caret]
  }
  const common = { id, label: text.how, help, problem }
  return (
    <>
      <Property {...common} isRequired>
        <textarea
          {...described(common)}
          ref={field}
          className="input"
          rows={4}
          spellCheck={false}
          autoCapitalize="off"
          value={shown}
          onChange={({ target }) => {
            change(target.value, 'formula')
            setIsWriting(true)
            clearTimeout(pause.current)
            pause.current = setTimeout(() => setIsWriting(false), aPause)
          }}
          onSelect={({ currentTarget: { selectionStart, selectionEnd } }) => {
            place.current = [selectionStart, selectionEnd]
          }}
        />
      </Property>
      {children}
      <Fold title={words.add}>
        <Answers
          sources={sources}
          nothing={words.noQuestions}
          nameIn={names.nameOf}
          onChoose={(question, option) => insert(names.nameOf(question, option))}
        />
      </Fold>
      <Fold title={text.addFunction}>
        <Functions id={`${id}-pieces`} onChoose={(name) => insert(`${text.functions[name].name}(`, ')')} />
      </Fold>
      <Fold title={text.try}>
        <Trial id={`${id}-try`} result={result} formula={formula} isWrong={found !== undefined} all={all} />
      </Fold>
    </>
  )
}

const Fold = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className="fold">
    <summary>
      <span className="question__label">{title}</span>
      <Icon name="menu" />
    </summary>
    <div className="fold__body">{children}</div>
  </details>
)

interface PieceProps {
  name: string
  /** What it is, or what it does. */
  hint?: string | undefined
  more?: string
  /** For who does not see what goes before it. */
  longName?: string
  onChoose: () => void
}

const Piece = ({ name, hint, more, longName, onChoose }: PieceProps) => (
  <button type="button" className="piece" onClick={onChoose}>
    {longName && <span className="visually-hidden">{text.example(longName)}</span>}
    <span className="piece__name" aria-hidden={longName ? true : undefined}>
      {name}
    </span>
    {hint && <span className="piece__hint">{hint}</span>}
    {more && <span className="piece__hint">{more}</span>}
  </button>
)

interface AnswersProps {
  sources: Sources[]
  nothing: string
  nameIn: (question: string, option?: string) => string
  onChoose: (question: string, option?: string) => void
}

/** What goes before, with the options or the columns that they have. */
function Answers({ sources, nothing, nameIn, onChoose }: AnswersProps) {
  const some = sources.filter(({ questions }) => questions.length > 0)
  if (some.length === 0) return <p className="prop__help">{nothing}</p>
  return (
    <div className="pieces">
      {some.map(({ title, questions }) => (
        <div key={title}>
          {title && <p className="pieces__title">{title}</p>}
          <ul aria-label={title}>
            {questions.map((each) => {
              const kind = kindInFormula(each)!
              const inside = ['option', 'options', 'rows'].includes(kind) ? insideOf(each) : []
              return (
                <li key={each.id}>
                  <Piece
                    name={nameOf({ kind: 'question', part: each })}
                    hint={text.kinds[kind]}
                    onChoose={() => onChoose(each.id)}
                  />
                  {inside.length > 0 && (
                    <ul className="pieces__options">
                      {inside.map(({ id, name, kind: own }) => (
                        <li key={id}>
                          <Piece
                            name={name}
                            hint={own && text.kinds[own]}
                            longName={nameIn(each.id, id).slice(1, -1)}
                            onChoose={() => onChoose(each.id, id)}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

interface FunctionsProps {
  id: string
  onChoose: (name: FunctionName) => void
}

const Functions = ({ id, onChoose }: FunctionsProps) => (
  <div className="pieces">
    {Object.entries(functionGroups).map(([group, functions]) => (
      <div key={group}>
        <p className="pieces__title" id={`${id}-${group}`}>
          {text.groups[group as keyof typeof functionGroups]}
        </p>
        <ul aria-labelledby={`${id}-${group}`}>
          {functions.map((name) => {
            const { name: shown, how, does } = text.functions[name]
            return (
              <li key={name}>
                <Piece name={shown} hint={how} more={does} onChoose={() => onChoose(name)} />
              </li>
            )
          })}
        </ul>
        {group === 'text' && <p className="prop__help">{text.join}</p>}
      </div>
    ))}
  </div>
)

/** What is asked to try it: only its answer. How many files there are is enough. What is calculated in it is also asked. */
function sampleOf(question: Question, start: string): Question {
  const { id, type, label } = question
  const sample = { id: `${start}-${id}`, label: nameOf({ kind: 'question', part: question }) }
  if (type === 'file') return { ...sample, type: 'number', min: 0, unit: text.kinds.files } as Question
  const rest: Record<string, unknown> = { ...question }
  for (const name of [
    'help',
    'moreHelp',
    'format',
    'image',
    'video',
    'documents',
    'required',
    'calculation',
    'min',
    'max',
    'message',
  ])
    delete rest[name]
  if (question.type === 'table') {
    delete rest.minRows
    rest.columns = question.columns.map(({ required: _required, ...column }) => {
      const {
        min: _min,
        max: _max,
        calculation: _calculation,
        ...loose
      } = column as { min?: unknown; max?: unknown; calculation?: unknown }
      return loose
    })
  }
  return { ...rest, ...sample, ...(type === 'consent' && { label, help: question.help }) } as Question
}

interface TrialProps {
  /** The fields that it has are called after it. */
  id: string
  result: Question
  formula: string
  isWrong: boolean
  all: Question[]
}

/** With answers that are not kept anywhere, to see what comes out. */
function Trial({ id: start, result, formula, isWrong, all }: TrialProps) {
  const today = useToday(useInstallation().timeZone)
  const [written, setWritten] = useState<Written>({})
  const sources = questionsIn(formula)
    .flatMap((used) => all.find(({ id }) => id === used) ?? [])
    .toSorted((one, other) => all.indexOf(one) - all.indexOf(other))
    .map((question) => ({ question, sample: sampleOf(question, start) }))
  if (isWrong || formula.trim() === '') return <p className="prop__help">{text.notYet}</p>

  const values = toValues(
    {
      ...newForm(''),
      pages: [
        { id: 'try', title: '', blocks: [{ id: 'try', questions: sources.map(({ sample }) => sample) }] },
      ],
    },
    written,
  )
  const known = new Map(
    sources.map(({ question: each, sample }) => {
      const { answer, problem } = checkAnswer(sample, values[sample.id])
      // In a table, the rows that are right are enough.
      const isBlank = (problem !== undefined && each.type !== 'table') || answer === undefined
      const given = each.type === 'file' ? Array.from({ length: Number(answer ?? 0) }) : answer
      return [each.id, { question: each, ...(!isBlank && { answer: given }) }] as const
    }),
  )
  const { value } = calculate(formula, result, { find: (id) => known.get(id), today })
  return (
    <>
      {sources.length > 0 && <p className="prop__help">{text.tryHelp}</p>}
      <div className="trial">
        {sources.map(({ sample }) => (
          <QuestionField
            key={sample.id}
            question={sample}
            value={written[sample.id]}
            problem={undefined}
            onChange={(next) => setWritten((before) => ({ ...before, [sample.id]: next }))}
            onLeave={() => undefined}
          />
        ))}
      </div>
      <p className="trial__result" role="status">
        {value === undefined ? (
          text.nothing
        ) : (
          <>
            {text.result} <b>{answerLines(result, value as Answer).join(' ')}</b>
          </>
        )}
      </p>
    </>
  )
}
