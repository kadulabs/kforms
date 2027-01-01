import {
  type Answer,
  answerLines,
  calculate,
  type Calculation,
  calculationOf,
  canCalculate,
  checkAnswer,
  type FunctionName,
  kindInFormula,
  longestFormula,
  type PartChanges,
  type Question,
  questionsIn,
  questionsOf,
} from '@kaduforms/core'
import { type ReactNode, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { QuestionField } from '../fill/question.tsx'
import { useToday } from '../fill/use-today.ts'
import { toValues, type Written } from '../fill/written.ts'
import { messages } from '../messages.ts'
import { Icon, useInstallation } from '../pages/parts.tsx'
import { sourcesFor } from './branches.ts'
import { useEditor } from './context.ts'
import { CheckProperty, described, Property } from './fields.tsx'
import { formulaNames, functionGroups, insideOf, isUsable } from './formula-names.ts'
import { ids } from './ids.ts'
import { nameOf } from './names.ts'

const text = messages.edit.calculation

/** What can be said of a question that somebody answers, and not of one that is calculated. */
const ofAnswered = {
  required: undefined,
  requiredIf: undefined,
  points: undefined,
  answerKey: undefined,
  multiline: undefined,
  minLength: undefined,
  maxLength: undefined,
}

/** In the properties: whether it is calculated instead of being answered, and how. */
export function CalculationProperty({ question }: { question: Question }) {
  const { write } = useEditor()
  if (!canCalculate(question)) return null
  const calculation = calculationOf(question)
  const hasDecimals = question.type === 'number' && question.decimals === undefined
  return (
    <>
      <CheckProperty
        label={text.isCalculated}
        help={text.help}
        isChecked={calculation !== undefined}
        onChange={(isCalculated) =>
          write(
            question.id,
            (isCalculated
              ? { ...ofAnswered, ...(hasDecimals && { decimals: 2 }), calculation: { formula: '' } }
              : { calculation: undefined }) as PartChanges,
          )
        }
      />
      {calculation && <Formula question={question} calculation={calculation} />}
    </>
  )
}

/** How long somebody has to stop for what is half written to be wrong. */
const aPause = 1500

function Formula({ question, calculation }: { question: Question; calculation: Calculation }) {
  const { formula, canChange = false } = calculation
  const { state, problems, write } = useEditor()
  const { form } = state
  const names = useMemo(() => formulaNames(form), [form])
  const field = useRef<HTMLTextAreaElement>(null)
  /** Where a piece is added. Until somebody goes there, at the end. */
  const place = useRef<[start: number, end: number]>(undefined)
  const [typed, setTyped] = useState<string>()
  const [isWriting, setIsWriting] = useState(false)
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined)

  // As it is being written, while it is still what there is in the form: it can be undone, or changed by somebody else.
  const shown = typed !== undefined && names.kept(typed) === formula ? typed : names.shown(formula)
  /** In a `field`, what is written without doing another thing is undone at once. */
  const change = (next: string, within?: string) => {
    setTyped(next)
    const kept = names.kept(next).slice(0, longestFormula)
    write(question.id, { calculation: { ...calculation, formula: kept } } as PartChanges, within)
  }
  const found = problems.get(question.id)
  const problem = found?.isFormula && !isWriting ? found.what : undefined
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
  const common = { id: ids.formula, label: text.how, help: text.howHelp, problem }
  return (
    <div className="prop__more calculation" role="group" aria-label={text.isCalculated}>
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
          onBlur={() => setIsWriting(false)}
        />
      </Property>
      <CheckProperty
        label={text.canChange}
        help={text.canChangeHelp}
        isChecked={canChange}
        onChange={(isOnlyProposed) =>
          write(
            question.id,
            (isOnlyProposed
              ? { calculation: { formula, canChange: true } }
              : { ...ofAnswered, calculation: { formula } }) as PartChanges,
          )
        }
      />
      <Fold title={text.add}>
        <Answers
          question={question}
          nameIn={names.nameOf}
          onChoose={(id, option) => insert(names.nameOf(id, option))}
        />
      </Fold>
      <Fold title={text.addFunction}>
        <Functions onChoose={(name) => insert(`${text.functions[name].name}(`, ')')} />
      </Fold>
      <Fold title={text.try}>
        <Trial question={question} formula={formula} isWrong={found?.isFormula ?? false} />
      </Fold>
    </div>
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
  question: Question
  nameIn: (question: string, option?: string) => string
  onChoose: (question: string, option?: string) => void
}

/** The questions that go before, with their options or their columns if they have some. */
function Answers({ question, nameIn, onChoose }: AnswersProps) {
  const { form } = useEditor().state
  const sources = sourcesFor(form, question.id)
    .flatMap(({ questions }) => questions)
    .filter(isUsable)
  if (sources.length === 0) return <p className="prop__help">{text.noQuestions}</p>
  return (
    <ul className="pieces">
      {sources.map((each) => {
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
  )
}

const Functions = ({ onChoose }: { onChoose: (name: FunctionName) => void }) => (
  <div className="pieces">
    {Object.entries(functionGroups).map(([group, functions]) => (
      <div key={group}>
        <p className="pieces__title" id={`pieces-${group}`}>
          {text.groups[group as keyof typeof functionGroups]}
        </p>
        <ul aria-labelledby={`pieces-${group}`}>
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

/** What is asked to try it: only its answer. How many files there are is enough. */
function sampleOf(question: Question): Question {
  const { id, type, label } = question
  const sample = { id: `try-${id}`, label: nameOf({ kind: 'question', part: question }) }
  if (type === 'file') return { ...sample, type: 'number', min: 0, unit: text.kinds.files } as Question
  const rest: Record<string, unknown> = { ...question }
  for (const name of ['help', 'format', 'image', 'video', 'required', 'calculation', 'min', 'max', 'message'])
    delete rest[name]
  if (question.type === 'table') {
    delete rest.minRows
    rest.columns = question.columns.map(({ required: _required, ...column }) => {
      const { min: _min, max: _max, ...loose } = column as { min?: unknown; max?: unknown }
      return loose
    })
  }
  return { ...rest, ...sample, ...(type === 'consent' && { label, help: question.help }) } as Question
}

interface TrialProps {
  question: Question
  formula: string
  isWrong: boolean
}

/** With answers that are not kept anywhere, to see what comes out. */
function Trial({ question, formula, isWrong }: TrialProps) {
  const { form } = useEditor().state
  const today = useToday(useInstallation().timeZone)
  const [written, setWritten] = useState<Written>({})
  const used = questionsIn(formula)
  const sources = questionsOf(form.pages)
    .filter(({ id }) => used.includes(id))
    .map((each) => ({ question: each, sample: sampleOf(each) }))
  if (isWrong || formula.trim() === '') return <p className="prop__help">{text.notYet}</p>

  const values = toValues(
    {
      ...form,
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
  const { value } = calculate(formula, question, { find: (id) => known.get(id), today })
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
            onChange={(next) => setWritten((all) => ({ ...all, [sample.id]: next }))}
            onLeave={() => undefined}
          />
        ))}
      </div>
      <p className="trial__result" role="status">
        {value === undefined ? (
          text.nothing
        ) : (
          <>
            {text.result} <b>{answerLines(question, value as Answer).join(' ')}</b>
          </>
        )}
      </p>
    </>
  )
}
