import type { DoubtList, DoubtsOfPart, HelpChange } from '@kaduforms/api'
import { directionOf, helpPlaces, isSame, languageName, type Said } from '@kaduforms/core'
import { type FormEvent, useState } from 'react'
import { useRevalidator } from 'react-router'
import { changeHelp, statusOf } from '../api.ts'
import { RichProperty } from '../edit/rich-property.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import type { Notice } from './notice-line.tsx'

const text = messages.doubts.changing

type Published = NonNullable<DoubtList['published']>
/** Only what is not as it was, by its place. */
type Texts = Record<string, Said>

/** What has been begun and not published, by form and part: it is there when somebody comes back to it. */
const begun = new Map<string, { version: number | undefined; texts: Texts }>()
const keyOf = (slug: string, part: string) => `${slug}/${part}`
export const isHelpBegun = (slug: string, part: string) => begun.has(keyOf(slug, part))

const placesOf = ({ part: id, kind }: DoubtsOfPart) => helpPlaces({ id, kind })

/** What each of its texts says now, in all the languages of the form. */
function textsOf(part: DoubtsOfPart): Texts {
  const places = placesOf(part)
  const inOne = (
    { help, moreHelp, format }: Pick<DoubtsOfPart, 'help' | 'moreHelp' | 'format'>,
    before = '',
  ) => [
    [`${before}${places.help}`, { text: help ?? '', marks: format?.help ?? [] }],
    [`${before}${places.moreHelp}`, { text: moreHelp ?? '', marks: format?.moreHelp ?? [] }],
  ]
  return Object.fromEntries([
    ...inOne(part),
    ...Object.entries(part.translations ?? {}).flatMap(([language, said]) => inOne(said, `${language}/`)),
  ])
}

/** What somebody has been answered, at the end of the help that there already is. */
export function addToHelp(slug: string, part: DoubtsOfPart, { version }: Published, answer: string) {
  const key = keyOf(slug, part.part)
  const { moreHelp } = placesOf(part)
  const before = begun.get(key)
  const said = before?.texts[moreHelp] ?? textsOf(part)[moreHelp]!
  begun.set(key, {
    version: before?.version ?? version,
    texts: {
      ...before?.texts,
      [moreHelp]: { ...said, text: [said.text.trimEnd(), answer].filter(Boolean).join('\n\n') },
    },
  })
}

const idOf = ({ part }: DoubtsOfPart) => `help-${part}`
/** What who has accepted a text has read is not changed without asking for it again: that is another version. */
const namesOf = ({ isToAccept }: DoubtsOfPart): ('help' | 'moreHelp')[] =>
  isToAccept ? ['moreHelp'] : ['help', 'moreHelp']
/** To the first thing that is going to be written. */
export const goToHelp = (part: DoubtsOfPart, isAdded: boolean) =>
  document.getElementById(`${idOf(part)}-${isAdded ? 'moreHelp' : namesOf(part)[0]}`)?.focus()

interface Props {
  slug: string
  part: DoubtsOfPart
  published: Published
  /** An answer has just been put in it. */
  isAdded: boolean
  onDone: (notice: Notice) => void
  onCancel: () => void
}

const same = (one: Said, other: Said) =>
  isSame([one.text.trim(), one.marks ?? []], [other.text.trim(), other.marks ?? []])

/** To change what a part of the form explains. Only that is published. */
export function HelpEditor({ slug, part, published, isAdded, onDone, onCancel }: Props) {
  const key = keyOf(slug, part.part)
  const [texts, setTexts] = useState(() => begun.get(key)?.texts ?? {})
  const [problem, setProblem] = useState<string>()
  const [isPublishing, setIsPublishing] = useState(false)
  const { revalidate } = useRevalidator()
  /** The one that there was when this was begun. Nothing if what there is now has already been seen. */
  const [version, setVersion] = useState(() => (begun.has(key) ? begun.get(key)!.version : published.version))
  const now = textsOf(part)
  const places = placesOf(part)
  const languages = Object.keys(part.translations ?? {})
  const id = idOf(part)

  const write = (place: string, said: Said) => {
    const { [place]: _, ...others } = texts
    const next = same(said, now[place]!) ? others : { ...others, [place]: said }
    setTexts(next)
    setProblem(undefined)
    if (Object.keys(next).length > 0) begun.set(key, { version, texts: next })
    else begun.delete(key)
  }
  const saidAt = (place: string) => texts[place] ?? now[place]!

  const publish = async (event: FormEvent) => {
    event.preventDefault()
    if (isPublishing) return
    const changed = Object.keys(texts).filter((place) => now[place] && !same(texts[place]!, now[place]))
    if (changed.length === 0) return setProblem(text.same)
    setIsPublishing(true)
    const toSend = (from: Texts): HelpChange['texts'] =>
      changed.map((place) => ({ place, text: from[place]!.text, marks: from[place]!.marks ?? [] }))
    try {
      const done = await changeHelp(slug, { version: version ?? published.version, texts: toSend(texts) })
      begun.delete(key)
      await revalidate()
      onDone({
        text: done.isInDraft ? text.done : `${text.done} ${text.notInDraft}`,
        undo: async (say) => {
          try {
            await changeHelp(slug, { version: done.version, texts: toSend(now) })
            await revalidate()
            say({ text: text.undone })
          } catch (error) {
            say({ text: statusOf(error) === 409 ? text.changed : messages.confirm.failed, isProblem: true })
          }
        },
      })
    } catch (error) {
      const isChanged = statusOf(error) === 409
      // What there is now is over what has been written: it can be published over it.
      if (isChanged) {
        await revalidate()
        setVersion(undefined)
        begun.set(key, { version: undefined, texts })
      }
      setProblem(isChanged ? text.changedNow : messages.confirm.failed)
      setIsPublishing(false)
    }
  }

  const field = (name: 'help' | 'moreHelp', language?: string) => {
    const place = `${language ? `${language}/` : ''}${places[name]}`
    const { text: value, marks } = saidAt(place)
    const label = name === 'moreHelp' ? text.more : part.kind === 'question' ? text.help : text.description
    const hint = name === 'help' ? text.always : isAdded ? text.added : text.closed
    return (
      <RichProperty
        key={place}
        id={`${id}-${language ? `${language}-` : ''}${name}`}
        kind="long"
        label={language ? text.in(label, languageName(language)) : label}
        help={language ? undefined : hint}
        rows={name === 'help' ? 1 : 3}
        lang={language ?? published.language}
        className={language && directionOf(language) === 'rtl' ? 'rich--rtl' : ''}
        value={value}
        marks={marks}
        onChange={(said) => write(place, said)}
      />
    )
  }
  const names = namesOf(part)
  /** To translate a text that is not there is to translate nothing. */
  const toTranslate = (language: string) =>
    names.filter((name) => saidAt(places[name]).text.trim() || saidAt(`${language}/${places[name]}`).text)
  const stateIn = (language: string) => {
    const pending = names.filter((name) => texts[places[name]] && !texts[`${language}/${places[name]}`])
    if (pending.length === 0) return undefined
    return pending.some((name) => now[`${language}/${places[name]}`]!.text)
      ? text.stillOld
      : text.untranslated(languageName(published.language))
  }

  return (
    <form
      className="queries__new help-editor"
      aria-label={text.change}
      noValidate
      onSubmit={(event) => void publish(event)}
    >
      {part.isToAccept && <p className="prop__help">{text.toAccept}</p>}
      {names.map((name) => field(name))}
      {languages.map((language) => (
        <details key={language} className="fold">
          <summary>
            <span className="question__label">{text.language(languageName(language))}</span>
            <span className="fold__state">{stateIn(language)}</span>
            <Icon name="menu" />
          </summary>
          <div className="fold__body">{toTranslate(language).map((name) => field(name, language))}</div>
        </details>
      ))}
      <p className="prop__help">{text.only}</p>
      <div role="alert">{problem && <p className="notice notice--problem">{problem}</p>}</div>
      <div className="doubts__do">
        <button
          type="button"
          className="button"
          onClick={() => {
            begun.delete(key)
            onCancel()
          }}
        >
          {messages.confirm.cancel}
        </button>
        <button type="submit" className="button button--primary" aria-disabled={isPublishing || undefined}>
          {text.publish}
        </button>
      </div>
    </form>
  )
}
