import type { Draft } from '@kaduforms/api'
import { findPart } from '@kaduforms/core'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Link, useLoaderData, useLocation, useNavigate } from 'react-router'
import { changeAddress } from '../api.ts'
import { FormBar, PublishLink, useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { useInstitution } from '../pages/parts.tsx'
import { Canvas } from './canvas.tsx'
import { Here } from './company.tsx'
import { CompanyContext } from './company-context.ts'
import { EditorContext } from './context.ts'
import { languageOf, letterOf, theLanguages, theLetters, theLook } from './history.ts'
import { LanguagesStage } from './languages-stage.tsx'
import { LettersStage, LetterStage } from './letters-stage.tsx'
import { LookStage } from './look-stage.tsx'
import { IconButton } from '../pages/icon-button.tsx'
import { Outline } from './outline.tsx'
import { type ChangeAddress, Properties } from './properties.tsx'
import { nameOf } from './names.ts'
import { SaveState } from './save-state.tsx'
import type { Arrival, Undecided } from './saver.ts'
import { type News, Strip } from './strip.tsx'
import { fieldOf } from './text-places.ts'
import { TextsStage } from './texts-stage.tsx'
import { useEditing } from './use-editing.ts'
import { useCompany } from './use-company.ts'
import { useSaver, useSaving } from './use-saver.ts'

const text = messages.edit

/** To change a form. */
export function EditPage() {
  const draft = useLoaderData<Draft>()
  // Its address can change, and it is still the same one.
  return <FormEditor key={draft.id} draft={draft} />
}

function FormEditor({ draft }: { draft: Draft }) {
  const institution = useInstitution()
  const navigate = useNavigate()
  const { slug } = useManagedForm()
  // The page to publish it says where something has to be corrected.
  const { hash, state } = useLocation()
  const { field } = (state ?? {}) as { field?: string }
  const saving = useSaver(slug, draft)
  const { saver, isLost } = saving
  const { first } = saver
  const editor = useEditing(first.form, { part: hash.slice(1), ...(field && { field }) })
  const { form, selected, done, undone } = editor.state
  const [news, setNews] = useState<News | undefined>(() => newsOf(first.arrival, true))
  const { status, undecided } = useSaving(saving, form, (arrival) => {
    const { from, form: next, authors, wasOffline } = arrival
    if (next !== from) editor.receive(from, next)
    const found = selected === undefined ? undefined : findPart(from, selected)
    if (!found || findPart(next, found.part.id)) {
      if (wasOffline) setNews(newsOf(arrival))
      return
    }
    const { id } = found.part
    const by = authors.find(({ part }) => part === id)?.name
    setNews({ kind: 'removed', what: found.kind, name: nameOf(found), ...(by && { by }), id, before: from })
  })
  useShortcuts(editor.undo, editor.redo)
  const moveTo = (next: string) => {
    saver.moveTo(next)
    return navigate(`/manage/${next}/edit`, { replace: true })
  }
  const place = { slug, place: selected, isOver: status.kind === 'not-allowed' }
  const people = useCompany(place, saver, (next) => void moveTo(next))
  /** Which one of the texts to decide was seen last. */
  const lastSeen = useRef(-1)
  const goToUndecided = () => {
    lastSeen.current = (lastSeen.current + 1) % undecided.length
    editor.goTo(fieldOf(undecided[lastSeen.current]!.place))
  }
  const company = {
    people,
    undecided,
    decide: (one: Undecided, whose: 'mine' | 'theirs') => {
      if (whose === 'theirs') editor.writeText(one.place, one.theirs)
      saver.decide(one.place)
    },
  }

  const rename: ChangeAddress = async (next) => {
    const problems = text.properties.form
    try {
      if (!(await saver.flush())) return problems.addressFailed
      const result = await changeAddress(slug, next)
      if (typeof result === 'number') return result === 409 ? problems.addressTaken : problems.addressFailed
      await moveTo(next)
      return undefined
    } catch {
      return problems.addressFailed
    }
  }
  const retry = () => void saver.flush()
  return (
    <EditorContext value={editor}>
      <CompanyContext value={company}>
        <title>{`${text.title} · ${form.title} · ${institution}`}</title>
        <FormBar title={form.title}>
          <div className="form-bar__end">
            <Here />
            <SaveState
              status={status}
              undecided={undecided.length}
              onRetry={retry}
              onDecide={goToUndecided}
            />
            <div className="form-bar__history" role="group" aria-label={text.history}>
              <IconButton
                icon="undo"
                label={text.undo}
                isDisabled={done.length === 0}
                onPress={editor.undo}
              />
              <IconButton
                icon="redo"
                label={text.redo}
                isDisabled={undone.length === 0}
                onPress={editor.redo}
              />
            </div>
            <PublishLink
              notYet={status.kind === 'offline' ? 'strip' : undecided.length > 0 ? 'undecided' : undefined}
            />
          </div>
        </FormBar>
        <Strip
          status={status}
          news={news}
          isLost={isLost}
          form={form}
          onRetry={retry}
          onRecover={(before, id) => {
            setNews(undefined)
            editor.putBack(before, id)
          }}
          onClose={() => setNews(undefined)}
        />
        <p className="visually-hidden" role="status">
          <span key={editor.notice.number}>{editor.notice.text}</span>
        </p>
        <main className="editor">
          <Outline />
          <Stage selected={editor.state.selected} />
          <Properties onChangeAddress={rename} />
        </main>
        <Narrow slug={slug} />
      </CompanyContext>
    </EditorContext>
  )
}

/** What there is to say when what was not in the server gets there. Nothing, if nobody had changed anything. */
const newsOf = (arrival: Arrival | undefined, isResumed = false): News | undefined =>
  arrival && arrival.changes.mine + arrival.changes.theirs > 0
    ? { kind: 'back', arrival, isResumed }
    : undefined

/** In the middle. */
function Stage({ selected }: { selected: string | undefined }) {
  const language = languageOf(selected)
  if (language) return <TextsStage key={language} language={language} />
  if (selected === theLanguages) return <LanguagesStage />
  if (selected === theLetters) return <LettersStage />
  if (letterOf(selected)) return <LetterStage key={selected} />
  return selected === theLook ? <LookStage /> : <Canvas />
}

/** In place of the editor, where it does not fit. Only one of the two is there for who reads the page, so each one is its main part. */
function Narrow({ slug }: { slug: string }) {
  return (
    <main className="page editor-narrow">
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{text.narrow.title}</h2>
          <p className="message__text">{text.narrow.detail}</p>
          <Link className="button button--primary" to={`/manage/${slug}`}>
            {text.narrow.seeSubmissions}
          </Link>
        </div>
      </div>
    </main>
  )
}

/** In a field where somebody writes, the ones of the browser. */
const isWriting = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches('textarea, input:not([type="checkbox"], [type="radio"]), select'))

function useShortcuts(undo: () => void, redo: () => void) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key.toLowerCase()
    if (!(event.ctrlKey || event.metaKey) || event.altKey || isWriting(event.target)) return
    if (key !== 'z' && key !== 'y') return
    event.preventDefault()
    if (key === 'y' || event.shiftKey) redo()
    else undo()
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press(event)
    document.addEventListener('keydown', listen)
    return () => document.removeEventListener('keydown', listen)
  }, [])
}
