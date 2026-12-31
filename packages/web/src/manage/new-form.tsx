import type { ManagedForm, ManagedFormList } from '@kforms/api'
import { type Form, type ImageContents, newForm } from '@kforms/core'
import { type FormEvent, useRef, useState } from 'react'
import { Link, useLoaderData, useNavigate } from 'react-router'
import { createForm, getDraftAgain } from '../api.ts'
import { described, OptionText, Property } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { MessagePage, useInstitution } from '../pages/parts.tsx'
import { readFile, sendImages } from '../publish/definition-file.ts'
import { usePerson } from './layout.tsx'

const text = messages.newForm
type Start = 'blank' | 'copy' | 'file'

/** To create a form. Then it is written in the editor. */
export function NewForm() {
  const { mayCreateForms } = usePerson()
  const { forms } = useLoaderData<ManagedFormList>()
  if (mayCreateForms) return <Creation own={forms.filter(({ isOwn }) => isOwn)} />
  return (
    <MessagePage title={text.notAllowed.title} detail={text.notAllowed.detail}>
      <Link className="button button--primary" to="/manage">
        {messages.managedForm.goToMyForms}
      </Link>
    </MessagePage>
  )
}

function Creation({ own }: { own: ManagedForm[] }) {
  const institution = useInstitution()
  const navigate = useNavigate()
  const title = useRef<HTMLInputElement>(null)
  const original = useRef<HTMLSelectElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [start, setStart] = useState<Start>('blank')
  const [problem, setProblem] = useState<{ of: 'title' | Start; text: string }>()
  const [isCreating, setIsCreating] = useState(false)
  const problemOf = (of: 'title' | Start) => (problem?.of === of ? problem.text : undefined)
  const starts = (['blank', 'copy', 'file'] as const).filter((each) => each !== 'copy' || own.length > 0)

  /** The one that is chosen, without its title. */
  const readStart = async (): Promise<{ form: Form; images?: ImageContents } | { problem: string }> => {
    if (start === 'copy') return getDraftAgain(original.current!.value)
    if (start === 'blank') return { form: newForm('') }
    const chosen = file.current!.files?.[0]
    return chosen ? readFile(await chosen.text()) : { problem: text.file.missing }
  }
  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (isCreating) return
    const refuse = (of: 'title' | Start, what: string) => {
      setProblem({ of, text: what })
      setIsCreating(false)
      const field = { title, blank: title, copy: original, file }[of]
      field.current?.focus()
    }
    const written = title.current!.value.trim()
    if (!written) return refuse('title', text.missing)
    setProblem(undefined)
    setIsCreating(true)
    try {
      const read = await readStart()
      if ('problem' in read) return refuse(start, read.problem)
      const wrong = read.images && (await sendImages(read.images))
      if (wrong) return refuse(start, wrong)
      const { slug } = await createForm({ ...read.form, title: written })
      // To go back does not come here, where it would be created again.
      await navigate(`/manage/${slug}/edit`, { replace: true })
    } catch {
      refuse('title', text.failed)
    }
  }
  return (
    <main className="page page--narrow">
      <title>{`${text.title} · ${institution}`}</title>
      <h1 className="toolbar__title start__title">{text.title}</h1>
      <form className="block block--short start" noValidate onSubmit={(event) => void create(event)}>
        <Property id="new-title" label={text.name} help={text.nameHelp} problem={problemOf('title')}>
          <input
            {...described({ id: 'new-title', help: text.nameHelp, problem: problemOf('title') })}
            ref={title}
            className="input"
            type="text"
            maxLength={500}
            autoComplete="off"
            required
          />
        </Property>
        <fieldset className="prop">
          <legend className="question__label">{text.start}</legend>
          <div className="options">
            {starts.map((each) => (
              <label key={each} className="option">
                <input
                  className="option__mark"
                  type="radio"
                  name="start"
                  checked={start === each}
                  onChange={() => setStart(each)}
                />
                <OptionText name={text.starts[each].name} description={text.starts[each].detail} />
              </label>
            ))}
          </div>
        </fieldset>
        {start === 'copy' && (
          <Property
            id="new-original"
            className="start__more"
            label={text.copy.which}
            help={text.copy.help}
            problem={problemOf('copy')}
          >
            <select
              {...described({ id: 'new-original', help: text.copy.help, problem: problemOf('copy') })}
              ref={original}
              className="input"
            >
              {own.map(({ slug, title: name }) => (
                <option key={slug} value={slug}>
                  {name.trim() || messages.myForms.untitled}
                </option>
              ))}
            </select>
          </Property>
        )}
        {start === 'file' && (
          <Property
            id="new-file"
            className="start__more"
            label={text.file.which}
            help={text.file.help}
            problem={problemOf('file')}
          >
            <input
              {...described({ id: 'new-file', help: text.file.help, problem: problemOf('file') })}
              ref={file}
              className="input input--file"
              type="file"
              accept=".json,application/json"
            />
          </Property>
        )}
        <div className="start__actions">
          <Link className="button" to="/manage">
            {text.cancel}
          </Link>
          <button type="submit" className="button button--primary" aria-disabled={isCreating || undefined}>
            {isCreating ? text.creating : text.create}
          </button>
        </div>
      </form>
    </main>
  )
}
