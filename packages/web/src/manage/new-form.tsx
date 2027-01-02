import { canEdit, type ManagedForm, type ManagedFormList } from '@kaduforms/api'
import { type Form, newForm } from '@kaduforms/core'
import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { Link, useLoaderData } from 'react-router'
import { getDraftAgain } from '../api.ts'
import { FromDocument } from '../document/from-document.tsx'
import { described, Property } from '../edit/fields.tsx'
import { messages } from '../messages.ts'
import { Icon, MessagePage, useInstitution } from '../pages/parts.tsx'
import { readFile } from '../publish/definition-file.ts'
import type { Template } from '../templates/index.ts'
import { TemplateList } from '../templates/template-list.tsx'
import { type Start, useCreation, useOpenCollection } from './creation.ts'
import { usePerson } from './layout.tsx'

const text = messages.newForm

export interface Beginnings extends ManagedFormList {
  templates: readonly Template[]
}

/** The ways to begin a form. Then it is written in the editor. */
export function NewForm() {
  const institution = useInstitution()
  const { mayCreateForms } = usePerson()
  const { forms, collections, templates } = useLoaderData<Beginnings>()
  const { collection, query } = useOpenCollection()
  if (!mayCreateForms) return <MayNotCreate />
  const own = forms.filter(({ role }) => canEdit(role))
  const opened = collections.find(({ id }) => id === collection)
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${institution}`}</title>
      <Link className="back" to={`/manage${query}`}>
        <Icon name="back" />
        {messages.manage.myForms}
      </Link>
      <h1 className="toolbar__title start__title">{text.title}</h1>
      {opened && <p className="page__text">{messages.collections.createdIn(opened.name)}</p>}
      <div className="settings">
        <Blank />
        <FromDocument />
        {own.length > 0 && <Copy own={own} />}
        <section className="block block--short start__templates" aria-labelledby="templates">
          <h2 className="block__title" id="templates">
            {messages.templates.title}
          </h2>
          <TemplateList templates={templates} />
        </section>
      </div>
      <Import />
    </main>
  )
}

export const MayNotCreate = () => (
  <MessagePage title={text.notAllowed.title} detail={text.notAllowed.detail}>
    <Link className="button button--primary" to="/manage">
      {messages.managedForm.goToMyForms}
    </Link>
  </MessagePage>
)

function Blank() {
  const { title, help } = text.blank
  return (
    <section className="block block--short" aria-labelledby="blank">
      <h2 className="block__title" id="blank">
        {title}
      </h2>
      <TitleToCreate label={text.name} help={help} action={text.create} read={newForm} />
    </section>
  )
}

interface TitleProps {
  id?: string
  label: string
  help: string
  /** What the button says. */
  action: string
  proposed?: string
  className?: string
  /** What goes before the title. */
  children?: ReactNode
  /** Nobody is going to answer it. */
  isDelivered?: boolean | undefined
  read: (title: string) => Form | Promise<Form>
}

/** The title of a form and the button that creates it. */
export function TitleToCreate({
  id = 'new-title',
  label,
  help,
  action,
  proposed = '',
  className = '',
  children,
  isDelivered = false,
  read,
}: TitleProps) {
  const field = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string>()
  const { isCreating, create } = useCreation((what) => {
    setProblem(what)
    field.current?.focus()
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setProblem(undefined)
    void create(async (): Promise<Start> => {
      const title = field.current!.value.trim()
      return title ? { form: await read(title), isDelivered } : { problem: text.missing }
    })
  }
  return (
    <form className={`start ${className}`} noValidate onSubmit={submit}>
      {children}
      <Property id={id} label={label} help={help} problem={problem}>
        <div className="start__line">
          <input
            {...described({ id, help, problem })}
            key={proposed}
            ref={field}
            className="input"
            type="text"
            maxLength={500}
            autoComplete="off"
            defaultValue={proposed}
            required
          />
          <button type="submit" className="button button--primary" aria-disabled={isCreating || undefined}>
            {isCreating ? text.creating : action}
          </button>
        </div>
      </Property>
    </form>
  )
}

/** With another form as it is now, also if it is not published yet. */
function Copy({ own }: { own: ManagedForm[] }) {
  const [slug, setSlug] = useState(own[0]!.slug)
  const { title, which, name, help, action } = text.copy
  const original = own.find((form) => form.slug === slug)
  return (
    <section className="block block--short start__copy" aria-labelledby="copy">
      <h2 className="block__title" id="copy">
        {title}
      </h2>
      <TitleToCreate
        id="copy-title"
        label={name}
        help={help}
        action={action}
        proposed={original?.title.trim() ?? ''}
        isDelivered={original?.isDelivered}
        read={async (written) => ({ ...(await getDraftAgain(slug)).form, title: written })}
      >
        <Property id="new-original" label={which}>
          <select
            id="new-original"
            className="input"
            value={slug}
            onChange={({ target }) => setSlug(target.value)}
          >
            {own.map((form) => (
              <option key={form.slug} value={form.slug}>
                {form.title.trim() || messages.myForms.untitled}
              </option>
            ))}
          </select>
        </Property>
      </TitleToCreate>
    </section>
  )
}

/** The definition of a form, that somebody has downloaded. Few people need it, so it is after everything. */
function Import() {
  const field = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string>()
  const { isCreating, create } = useCreation((what) => {
    setProblem(what)
    field.current?.focus()
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setProblem(undefined)
    void create(async () => {
      const chosen = field.current!.files?.[0]
      return chosen ? readFile(await chosen.text()) : { problem: text.file.missing }
    })
  }
  const { title, which, help, action, reading } = text.file
  return (
    <details className="fold start__import">
      <summary>
        <span className="question__label">{title}</span>
        <Icon name="menu" />
      </summary>
      <form className="fold__body" noValidate onSubmit={submit}>
        <Property id="new-file" label={which} help={help} problem={problem}>
          <div className="start__line">
            <input
              {...described({ id: 'new-file', help, problem })}
              ref={field}
              className="input input--file"
              type="file"
              accept=".json,application/json"
            />
            <button type="submit" className="button" aria-disabled={isCreating || undefined}>
              {isCreating ? reading : action}
            </button>
          </div>
        </Property>
      </form>
    </details>
  )
}
