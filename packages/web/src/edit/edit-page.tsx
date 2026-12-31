import type { Draft } from '@kforms/api'
import { useEffect, useEffectEvent } from 'react'
import { Link, useLoaderData, useLocation, useNavigate } from 'react-router'
import { changeAddress } from '../api.ts'
import { FormBar, PublishLink, useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { useInstitution } from '../pages/parts.tsx'
import { Canvas } from './canvas.tsx'
import { EditorContext } from './context.ts'
import { languageOf, theLanguages, theLook } from './history.ts'
import { LanguagesStage } from './languages-stage.tsx'
import { LookStage } from './look-stage.tsx'
import { IconButton } from '../pages/icon-button.tsx'
import { Outline } from './outline.tsx'
import { type ChangeAddress, Properties } from './properties.tsx'
import { SaveProblem, SaveState } from './save-state.tsx'
import { TextsStage } from './texts-stage.tsx'
import { useEditing } from './use-editing.ts'
import { useSaver } from './use-saver.ts'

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
  const editor = useEditing(draft.form, { part: hash.slice(1), ...(field && { field }) })
  const { form, done, undone } = editor.state
  const { saver, status } = useSaver(slug, draft, form)
  useShortcuts(editor.undo, editor.redo)

  const rename: ChangeAddress = async (next) => {
    const problems = text.properties.form
    try {
      if (!(await saver.flush())) return problems.addressFailed
      const result = await changeAddress(slug, next)
      if (typeof result === 'number') return result === 409 ? problems.addressTaken : problems.addressFailed
      saver.moveTo(next)
      await navigate(`/manage/${next}/edit`, { replace: true })
      return undefined
    } catch {
      return problems.addressFailed
    }
  }
  const retry = () => void saver.flush()
  return (
    <EditorContext value={editor}>
      <title>{`${text.title} · ${form.title} · ${institution}`}</title>
      <FormBar title={form.title}>
        <div className="form-bar__end">
          <SaveState status={status} onRetry={retry} />
          <div className="form-bar__history" role="group" aria-label={text.history}>
            <IconButton icon="undo" label={text.undo} isDisabled={done.length === 0} onPress={editor.undo} />
            <IconButton
              icon="redo"
              label={text.redo}
              isDisabled={undone.length === 0}
              onPress={editor.redo}
            />
          </div>
          <PublishLink />
        </div>
      </FormBar>
      <SaveProblem
        status={status}
        onRetry={retry}
        onTakeTheirs={() => editor.replace(saver.takeTheirs())}
        onKeepMine={saver.keepMine}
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
    </EditorContext>
  )
}

/** In the middle. */
function Stage({ selected }: { selected: string | undefined }) {
  const language = languageOf(selected)
  if (language) return <TextsStage key={language} language={language} />
  if (selected === theLanguages) return <LanguagesStage />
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
