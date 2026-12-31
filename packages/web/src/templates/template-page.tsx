import { questionsOf } from '@kforms/core'
import { Link, useLoaderData } from 'react-router'
import { MayNotCreate, TitleToCreate } from '../manage/new-form.tsx'
import { templateTrialAddress } from '../fill/filling.ts'
import { usePerson } from '../manage/layout.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { PreviewFrame } from '../publish/preview-page.tsx'
import { formFrom, type Template } from './index.ts'

const text = messages.templates

/** A template as who answers would see it, before a form is created with it. */
export function TemplatePage() {
  const institution = useInstitution()
  const { mayCreateForms } = usePerson()
  const template = useLoaderData<Template>()
  if (!mayCreateForms) return <MayNotCreate />
  const { name, use, form } = template
  const { title, summary, pages } = form
  return (
    <main className="page preview preview--wide">
      <title>{`${title} · ${institution}`}</title>
      <Link className="back" to="/manage/new">
        <Icon name="back" />
        {messages.newForm.title}
      </Link>
      <div className="template">
        <div className="template__what">
          <h1 className="toolbar__title">{title}</h1>
          <p>{text.about(use, questionsOf(pages).length, pages.length)}</p>
          <p>{summary}</p>
        </div>
        <TitleToCreate
          className="template__use"
          label={text.name}
          help={text.help}
          action={text.use}
          proposed={title}
          read={(written) => formFrom(template, written)}
        />
      </div>
      <PreviewFrame address={templateTrialAddress(name)} title={title} />
    </main>
  )
}
