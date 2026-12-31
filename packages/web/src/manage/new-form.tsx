import { newForm } from '@kforms/core'
import { type FormEvent, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { createForm } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon, MessagePage, useInstitution } from '../pages/parts.tsx'
import { usePerson } from './layout.tsx'

const text = messages.newForm

/** To create a form. Then it is written in the editor. */
export function NewForm() {
  const institution = useInstitution()
  const { mayCreateForms } = usePerson()
  const navigate = useNavigate()
  const field = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string>()
  const [isCreating, setIsCreating] = useState(false)

  const create = async (event: FormEvent) => {
    event.preventDefault()
    if (isCreating) return
    const title = field.current!.value.trim()
    if (!title) {
      setProblem(text.missing)
      return field.current!.focus()
    }
    setIsCreating(true)
    try {
      const { slug } = await createForm(newForm(title))
      // To go back does not come here, where it would be created again.
      await navigate(`/manage/${slug}/edit`, { replace: true })
    } catch {
      setProblem(text.failed)
      setIsCreating(false)
      field.current?.focus()
    }
  }
  if (!mayCreateForms)
    return (
      <MessagePage title={text.notAllowed.title} detail={text.notAllowed.detail}>
        <Link className="button button--primary" to="/manage">
          {messages.managedForm.goToMyForms}
        </Link>
      </MessagePage>
    )
  return (
    <main className="page page--narrow">
      <title>{`${text.title} · ${institution}`}</title>
      <h1 className="toolbar__title start__title">{text.title}</h1>
      <form className="block block--short start" noValidate onSubmit={(event) => void create(event)}>
        <div className="prop">
          <label className="question__label" htmlFor="new-title">
            {text.name}
          </label>
          <div>
            <input
              ref={field}
              className="input"
              id="new-title"
              type="text"
              maxLength={500}
              autoComplete="off"
              required
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? 'new-title-problem' : 'new-title-help'}
            />
            {problem && (
              <p className="question__error" id="new-title-problem">
                <Icon name="alert" />
                <span>
                  <span className="visually-hidden">{messages.fill.error}</span> {problem}
                </span>
              </p>
            )}
          </div>
          <p className="prop__help" id="new-title-help">
            {text.nameHelp}
          </p>
        </div>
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
