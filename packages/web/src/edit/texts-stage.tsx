import {
  directionOf,
  type Form,
  type FormText,
  languageName,
  type PlacedText,
  progressOf,
  stateOf,
  textsByPage,
  translationOf,
} from '@kaduforms/core'
import { useState } from 'react'
import { messages } from '../messages.ts'
import { useEditor } from './context.ts'
import { ids } from './ids.ts'
import { titleOfLanguage } from './language-names.ts'
import { placeName } from './names.ts'
import { type RowKind, TextRow } from './text-row.tsx'

const text = messages.edit.languages

type Filter = 'all' | 'missing' | 'old'

/** What is seen of a page, or of the form itself. */
interface Group {
  name: string
  /** All the texts that there are in it. */
  texts: FormText[]
  seen: PlacedText[]
}

/** In the middle, with a language: each text of the form beside what it says in it. */
export function TextsStage({ language }: { language: string }) {
  const { form } = useEditor().state
  const [filter, setFilter] = useState<Filter>('all')
  /** The ones that were there when it was chosen: one that is translated does not go away while somebody is writing in it. */
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set())
  const { total, missing, old } = progressOf(form, language)
  const isIn = (one: FormText, which: Filter) =>
    which === 'all' || stateOf(one, translationOf(form, language, one.key)) === which

  const all: Group[] = textsByPage(form).map(({ page, isOfLetters, texts }) => ({
    name: page ? placeName(form, page) : isOfLetters ? messages.edit.letters.title : messages.edit.formData,
    texts,
    seen: texts.filter((one) => kept.has(one.key) || isIn(one, filter)),
  }))
  const groups = all.filter(({ seen }) => seen.length > 0)
  const choose = (which: Filter) => {
    const texts = all.flatMap((group) => group.texts)
    setFilter(which)
    setKept(new Set(texts.filter((one) => isIn(one, which)).map(({ key }) => key)))
  }
  const name = languageName(language)
  return (
    <section
      className="editor__form editor__texts"
      id={ids.form}
      aria-label={text.translation(name)}
      tabIndex={-1}
    >
      <div className="texts__head">
        <div className="texts__bar">
          <h2>{titleOfLanguage(language)}</h2>
          <div className="switch" role="group" aria-label={text.filter}>
            {Object.entries({ all: total, missing, old }).map(([which, count]) => (
              <button
                key={which}
                type="button"
                className="switch__item"
                aria-pressed={which === filter}
                onClick={() => choose(which as Filter)}
              >
                {text.filters[which as Filter]} <span>{count}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="texts__names" aria-hidden="true">
          <span>{titleOfLanguage(form.language)}</span>
          <span>{titleOfLanguage(language)}</span>
        </div>
      </div>
      {groups.map(({ name: heading, texts, seen }) => (
        <section key={heading} className="block block--short texts" aria-label={heading}>
          <h3 className="block__title">
            {heading}
            <span className="texts__count">{countOf(form, language, texts, filter)}</span>
          </h3>
          <Texts language={language} texts={seen} />
        </section>
      ))}
      {groups.length === 0 && (
        <div className="block block--short texts">
          <div className="message">
            <h3 className="message__title">{filter === 'old' ? text.noneOld : text.noneMissing}</h3>
            <p className="message__text">
              {missing > 0
                ? text.stillMissing(missing)
                : old > 0
                  ? text.stillOld(old)
                  : text.allDone(total, name)}
            </p>
            <button type="button" className="button" onClick={() => choose('all')}>
              {text.seeAll}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function countOf(form: Form, language: string, texts: FormText[], filter: Filter): string {
  const states = texts.map((one) => stateOf(one, translationOf(form, language, one.key)))
  const count = (state: 'missing' | 'old' | 'done') => states.filter((each) => each === state).length
  if (filter === 'missing' && count('missing') > 0) return text.missing(count('missing'))
  if (filter === 'old' && count('old') > 0) return text.old(count('old'))
  return text.progress(count('done'), texts.length)
}

function Texts({ language, texts }: { language: string; texts: PlacedText[] }) {
  const seen = new Set(texts.map(({ key }) => key))
  const rows = texts.flatMap((one, index) => {
    const { heading } = one
    // An option is not understood without its question. It is said once, before the first of its texts.
    const isSaid = !heading || seen.has(heading.key) || texts[index - 1]?.heading === heading
    const row = { one, isContext: false }
    return isSaid ? [row] : [{ one: heading, isContext: true }, row]
  })
  const all = rows.map(({ one }) => one)
  return rows.map(({ one, isContext }, index) =>
    isContext ? (
      <Context key={`${one.key} context`} language={language} one={one} kind={kindIn(all, index)} />
    ) : (
      <TextRow
        key={one.key}
        language={language}
        one={one}
        kind={kindIn(all, index)}
        isFirst={isHeading(one)}
      />
    ),
  )
}

const isHeading = ({ kind }: FormText) => ['title', 'page', 'block', 'question', 'letter'].includes(kind)

/** What it is. The options of a question are named once, if there is nothing between them. */
function kindIn(texts: FormText[], index: number): RowKind {
  const { kind } = texts[index]!
  const name = text.kinds[kind]
  if (kind !== 'option' && kind !== 'row' && kind !== 'column') return { name, seen: name }
  if (texts[index - 1]?.kind === kind) return { name, seen: '' }
  const heading = texts.slice(0, index).findLastIndex(isHeading)
  const isFirst = !texts.slice(heading + 1, index).some((each) => each.kind === kind)
  return { name, seen: isFirst && texts[index + 1]?.kind === kind ? text.several[kind] : name }
}

interface ContextProps {
  language: string
  one: FormText
  kind: RowKind
}

/** The question of what there is to translate, only to be read. */
function Context({ language, one, kind }: ContextProps) {
  const { form } = useEditor().state
  const said = translationOf(form, language, one.key)
  return (
    <div className="text text--context text--first">
      <span className="text__kind" aria-hidden="true">
        {kind.seen}
      </span>
      <p className="text__original">
        <span className="visually-hidden">{kind.name}: </span>
        <span lang={form.language} dir={directionOf(form.language)}>
          {one.text}
        </span>
      </p>
      {said && (
        <p className="text__done" lang={language} dir={directionOf(language)}>
          {said.text}
        </p>
      )}
    </div>
  )
}
