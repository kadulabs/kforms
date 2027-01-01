import {
  diffOf,
  directionOf,
  type FormText,
  type Passage,
  repeatedOf,
  type Said,
  stateOf,
  translate,
  type Translation,
  translationOf,
} from '@kaduforms/core'
import { type FocusEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LongText, RichText } from '../fill/rich-text.tsx'
import { messages } from '../messages.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { Icon } from '../pages/parts.tsx'
import { Clash, useWriter } from './company.tsx'
import { useEditor } from './context.ts'
import { dataOf, type FormData, passagesAt, withNames } from './datum-names.ts'
import { ids } from './ids.ts'
import { RichField } from './rich-property.tsx'
import { whenReleased } from './when-released.ts'

const text = messages.edit.languages

/** What a text is, and what is seen of that: several in a row are only named once. */
export interface RowKind {
  name: string
  seen: string
}

interface Props {
  language: string
  one: FormText
  kind: RowKind
  /** Something begins with it, such as a question. */
  isFirst: boolean
}

/** What was filled in at the same time, and what each one said before. */
type Repeated = { one: FormText; before: Said | undefined }[]

/** A text, and beside it what it says in the language. */
export function TextRow({ language, one, kind, isFirst }: Props) {
  const editor = useEditor()
  const { form } = editor.state
  const translation = translationOf(form, language, one.key)
  const said = saidOf(translation)
  const state = stateOf(one, translation)
  const id = ids.translation(one.key)
  const writer = useWriter(id)

  /** Somebody is in it, also while they look at another window. */
  const isInside = useRef(false)
  /** What it said when somebody came. */
  const before = useRef<Said>(undefined)
  /** What the original said then, if it says something else now. To write in the field does not take it away until it is left. */
  const [lastFrom, setLastFrom] = useState<string>()
  const [repeated, setRepeated] = useState<Repeated>([])
  const isAlone = useRef(false)
  // If they have been changed later, or it has been undone, they are not the same any more.
  const filled = said
    ? repeated.filter((each) => isSame(saidOf(translationOf(form, language, each.one.key)), said))
    : []
  const latest = useRef(said)
  useLayoutEffect(() => {
    latest.current = said
  })
  const from = state === 'old' ? translation?.from : lastFrom

  const passages = passagesAt(form, one.key)
  /** What can be put in it, if it is what a letter says. */
  const data = useMemo(
    () => (one.kind === 'letterText' ? dataOf(form, language) : undefined),
    [one.kind, form, language],
  )
  const hasFormat = Boolean(data ?? (one.format && (one.marks?.length || said?.marks?.length)))
  // What had some goes on being the same field, also without any left.
  const [hadFormat, setHadFormat] = useState(hasFormat)
  if (hasFormat && !hadFormat) setHadFormat(true)

  const come = () => {
    if (isInside.current) return
    isInside.current = true
    before.current = said
    setLastFrom(state === 'old' ? translation?.from : undefined)
  }
  const leave = ({ currentTarget, relatedTarget }: FocusEvent) => {
    if (currentTarget.contains(relatedTarget) || currentTarget.contains(document.activeElement)) return
    isInside.current = false
    const hasChanged = !isSame(said, before.current)
    const others =
      said && hasChanged && !isAlone.current ? repeatedOf(form, language, one, before.current) : []
    whenReleased(() => {
      setLastFrom(undefined)
      // What was pressed can be the button to undo it.
      if (!said || others.length === 0 || !isSame(latest.current, said)) return
      setRepeated(
        others.map((each) => ({ one: each, before: saidOf(translationOf(form, language, each.key)) })),
      )
      editor.update((next) => others.reduce((all, each) => translate(all, language, each, said), next))
      editor.say(text.repeated(others.length))
    })
  }
  const onlyHere = () => {
    isAlone.current = true
    setRepeated([])
    document.getElementById(id)?.focus()
    editor.update((next) =>
      filled.reduce((all, each) => translate(all, language, each.one, each.before ?? { text: '' }), next),
    )
  }
  const write = (next: Said) => {
    if (repeated.length > 0) setRepeated([])
    editor.translate(language, one, next)
  }
  const copy = () => {
    write({ text: one.text, marks: one.marks })
    document.getElementById(id)?.focus()
  }

  const isMissing = state === 'missing'
  const way = directionOf(language)
  const isLong = one.format === 'lines' || one.kind === 'transcript'
  const common = {
    id,
    lang: language,
    placeholder: text.notTranslated,
    'aria-describedby': from === undefined ? undefined : `${id}-old`,
  }
  const names = [
    'text',
    isFirst && 'text--first text--strong',
    isMissing && 'text--missing',
    from !== undefined && 'text--old',
    hadFormat && 'text--rich',
  ]
  return (
    <div className={names.filter(Boolean).join(' ')}>
      <span className="text__kind" aria-hidden="true">
        {kind.seen}
      </span>
      <Original
        one={one}
        language={form.language}
        from={from}
        id={id}
        name={kind.name}
        isRich={hadFormat}
        data={data}
        passages={passages}
      />
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- It only knows when somebody comes to what is inside, or leaves it. */}
      <div className={`text__field text__field--${way}${writer.className}`} onFocus={come} onBlur={leave}>
        {hadFormat ? (
          <>
            <span className="text__rich" aria-hidden="true">
              {text.withFormat}
            </span>
            <RichField
              {...common}
              className={way === 'rtl' ? 'rich--rtl' : ''}
              name={kind.name}
              kind={one.format === 'lines' ? 'long' : one.format === 'option' ? 'option' : 'line'}
              hasRoom
              data={data}
              passages={passages}
              isTranslation
              value={said?.text}
              marks={said?.marks}
              aria-labelledby={`${id}-original`}
              onChange={write}
            />
          </>
        ) : (
          <textarea
            {...common}
            dir={way}
            className="input"
            rows={rowsOf(said?.text ?? '')}
            maxLength={isLong ? 10_000 : 500}
            value={said?.text ?? ''}
            onChange={({ target }) =>
              write({ text: isLong ? target.value : target.value.replace(/\s*[\r\n]+\s*/g, ' ') })
            }
          />
        )}
        {writer.note}
        <Clash field={id} />
        {isMissing && (
          <IconButton
            className="text__copy"
            icon="copy"
            label={text.copy}
            longLabel={`${text.copy}: «${one.text}»`}
            onPress={copy}
          />
        )}
        {from !== undefined && (
          <div className="text__old">
            <p id={`${id}-old`}>
              <Icon name="changed" />
              <span>
                {text.changed} <span className="visually-hidden">{text.before(from)}</span>
              </span>
            </p>
            {state === 'old' && (
              <button
                type="button"
                className="link-button"
                onClick={() => editor.confirmTranslation(language, one)}
              >
                {text.stillFine}
              </button>
            )}
          </div>
        )}
        {filled.length > 0 && (
          <p className="text__note">
            <span>{text.repeated(filled.length)}</span>
            <button type="button" className="link-button" onClick={onlyHere}>
              {text.onlyHere}
            </button>
          </p>
        )}
      </div>
    </div>
  )
}

const saidOf = (translation: Translation | undefined): Said | undefined =>
  translation && { text: translation.text, marks: translation.format }
const isSame = (one: Said | undefined, other: Said | undefined) =>
  one?.text === other?.text && JSON.stringify(one?.marks ?? []) === JSON.stringify(other?.marks ?? [])

/** For the browsers where a field does not grow on its own. */
const rowsOf = (written: string) =>
  written.split('\n').reduce((rows, line) => rows + Math.max(1, Math.ceil(line.length / 45)), 0)

interface OriginalProps {
  one: FormText
  language: string
  from: string | undefined
  /** The one of its field. */
  id: string
  name: string
  isRich: boolean
  data: FormData | undefined
  passages: Passage[] | undefined
}

/** What it says in the language in which it was written. If it has changed, with what is new and what is not there any more. */
function Original({ one, language, from, id, name, isRich, data, passages }: OriginalProps) {
  const read = (said: Said) => (data ? withNames(said, data, passages) : said)
  const { text: said, marks } = read(one)
  const way = { lang: language, dir: directionOf(language) }
  const isLong = one.format === 'lines'
  const content = (
    <>
      <span className="visually-hidden">{name}: </span>
      {from !== undefined ? (
        <span {...way}>
          <Difference before={read({ text: from }).text} now={said} />
        </span>
      ) : !isRich ? (
        <span {...way}>{said}</span>
      ) : isLong ? (
        <div {...way}>
          <LongText className="" text={said} marks={marks} />
        </div>
      ) : (
        <span {...way}>
          <RichText text={said} marks={marks} />
        </span>
      )}
    </>
  )
  // The field that can have format is not one of the ones that a label is for.
  return isRich ? (
    <div className="text__original" id={`${id}-original`}>
      {content}
    </div>
  ) : (
    <label className="text__original" htmlFor={id}>
      {content}
    </label>
  )
}

const Difference = ({ before, now }: { before: string; now: string }) =>
  diffOf(before, now).map(({ text: piece, only }, index) => {
    const Piece = only === 'before' ? 'del' : only === 'now' ? 'ins' : 'span'
    // oxlint-disable-next-line react/no-array-index-key -- None of them keeps anything.
    return <Piece key={index}>{piece}</Piece>
  })
