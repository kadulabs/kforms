/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   In a narrow window the table is seen as a list, and then some browsers forget that it is a table. */
import { type ListedSection, longestInSection, type SectionList } from '@kaduforms/api'
import { type FormEvent, useRef, useState } from 'react'
import { isRouteErrorResponse, Link, useLoaderData, useNavigate, useRouteError } from 'react-router'
import { createSection } from '../api.ts'
import { described, Property } from '../edit/fields.tsx'
import { usePerson } from '../manage/layout.tsx'
import { NoticeLine, useNotice } from '../manage/notice-line.tsx'
import { ManageProblem } from '../manage/problem.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, MessagePage, useInstitution } from '../pages/parts.tsx'

const text = messages.sections

/** The parts of the home page, for who runs the installation. */
export function SectionsPage() {
  const institution = useInstitution()
  const { sections } = useLoaderData<SectionList>()
  const [notice, setNotice] = useNotice()
  const [isAdding, setIsAdding] = useState(false)
  return (
    <main className="page page--list page--sections">
      <title>{`${text.title} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">{text.title}</h1>
        {!isAdding && (
          <button type="button" className="button button--primary" onClick={() => setIsAdding(true)}>
            <Icon name="plus" />
            {text.add}
          </button>
        )}
      </div>
      <p className="list-note">{text.detail}</p>
      <NoticeLine notice={notice} say={setNotice} />
      {isAdding && <NewSection />}
      <div className="block">
        {sections.length > 0 ? (
          <SectionsTable sections={sections} />
        ) : (
          <EmptyMessage icon="list" {...text.none} />
        )}
      </div>
    </main>
  )
}

function NewSection() {
  const navigate = useNavigate()
  const field = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string>()
  const [isCreating, setIsCreating] = useState(false)
  const refuse = (what: string) => {
    setProblem(what)
    setIsCreating(false)
    field.current?.focus()
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (isCreating) return
    const name = field.current!.value.trim()
    if (!name) return refuse(text.missing)
    setIsCreating(true)
    setProblem(undefined)
    try {
      const created = await createSection(name)
      if (!created) return refuse(text.nameTaken)
      await navigate(`/sections/${created.slug}`)
    } catch {
      refuse(text.failed)
    }
  }
  const common = { id: 'new-section', label: text.name, help: text.nameHelp, problem }
  return (
    <section className="block block--short" aria-labelledby="add-section">
      <h2 className="block__title" id="add-section">
        {text.add}
      </h2>
      <form className="start" noValidate onSubmit={(event) => void submit(event)}>
        <Property {...common}>
          <div className="start__line">
            <input
              {...described(common)}
              ref={field}
              className="input"
              type="text"
              maxLength={longestInSection.name}
              autoComplete="off"
              // It is there because somebody has just asked for it.
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- It is what the button opens.
              autoFocus
              required
            />
            <button type="submit" className="button button--primary" aria-disabled={isCreating || undefined}>
              {isCreating ? text.creating : text.create}
            </button>
          </div>
        </Property>
      </form>
    </section>
  )
}

const SectionsTable = ({ sections }: { sections: ListedSection[] }) => (
  <table className="forms forms--sections" role="table" aria-label={text.title}>
    <thead role="rowgroup">
      <tr role="row">
        <th role="columnheader">{text.columns.name}</th>
        <th role="columnheader">{text.columns.address}</th>
        <th role="columnheader" className="forms__count">
          {text.columns.forms}
        </th>
        <th role="columnheader">{text.columns.who}</th>
        <th role="columnheader">
          <span className="visually-hidden">{text.columns.actions}</span>
        </th>
      </tr>
    </thead>
    <tbody role="rowgroup">
      {sections.map((section) => (
        <Row key={section.slug} section={section} />
      ))}
    </tbody>
  </table>
)

const Row = ({ section: { slug, name, isLimited, allowed, forms } }: { section: ListedSection }) => (
  <tr role="row">
    <th role="rowheader">{name}</th>
    <td role="cell" className="forms__address">
      <Link to={`/section/${slug}`}>{`/section/${slug}`}</Link>
    </td>
    <td role="cell" className="forms__count">
      {forms.toLocaleString('es-ES')}
      <span className="forms__unit">{text.forms(forms)}</span>
    </td>
    <td role="cell">{text.who.short(isLimited, allowed)}</td>
    <td role="cell" className="forms__actions">
      <Link className="forms__main" to={`/sections/${slug}`}>
        {text.change}
        <span className="visually-hidden">{text.which(name)}</span>
      </Link>
    </td>
  </tr>
)

/** Who does not run the installation has nothing to do here. And somebody else can have removed the section. */
export function SectionsProblem() {
  const error = useRouteError()
  const { email } = usePerson()
  const status = isRouteErrorResponse(error) ? error.status : undefined
  if (status === 403)
    return (
      <MessagePage title={messages.managedForm.notShared.title} detail={text.notYours(email)}>
        <Link className="button button--primary" to="/">
          {messages.goHome}
        </Link>
      </MessagePage>
    )
  if (status !== 404) return <ManageProblem />
  return (
    <MessagePage title={text.gone.title} detail={text.gone.detail}>
      <Link className="button button--primary" to="/sections">
        {text.gone.goBack}
      </Link>
    </MessagePage>
  )
}
