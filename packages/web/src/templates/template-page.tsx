import type { SharedTemplate } from '@kaduforms/api'
import { type Form, questionsOf } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { Link, useLoaderData } from 'react-router'
import { sharedTrialAddress, templateTrialAddress } from '../fill/filling.ts'
import { useOpenCollection } from '../manage/creation.ts'
import { MayNotCreate, TitleToCreate } from '../manage/new-form.tsx'
import { usePerson } from '../manage/layout.tsx'
import { messages } from '../messages.ts'
import { Icon, MessagePage, useInstitution } from '../pages/parts.tsx'
import { PreviewFrame } from '../publish/preview-page.tsx'
import { formFrom, type Template } from './index.ts'
import { copyOf } from './shared.ts'

const text = messages.templates

/** One of the templates that come with the program, before a form is created with it. */
export function TemplatePage() {
  const { mayCreateForms } = usePerson()
  const template = useLoaderData<Template>()
  const { query } = useOpenCollection()
  if (!mayCreateForms) return <MayNotCreate />
  const { name, use, form } = template
  return (
    <Template
      form={form}
      back={
        <Link className="back" to={`/manage/new${query}`}>
          <Icon name="back" />
          {messages.newForm.title}
        </Link>
      }
      trial={templateTrialAddress(name)}
      action={text.use}
      help={text.help}
      read={(title) => formFrom(template, title)}
    >
      <p>
        {text.about(use)} {text.size(questionsOf(form.pages).length, form.pages.length)} {text.brackets}
      </p>
      <p>{form.summary}</p>
    </Template>
  )
}

export interface OpenedTemplate {
  code: string
  /** Nothing if its link has been cancelled, or is not whole. */
  shared?: SharedTemplate | undefined
}

/** A form that somebody has shared for others to make their own copy. */
export function SharedTemplatePage() {
  const institution = useInstitution()
  const { mayCreateForms } = usePerson()
  const { code, shared } = useLoaderData<OpenedTemplate>()
  const { gone } = text
  if (!shared)
    return (
      <>
        <title>{`${gone.title} · ${institution}`}</title>
        <MessagePage title={gone.title} detail={gone.detail}>
          <Link className="button button--primary" to={mayCreateForms ? '/manage' : '/'}>
            {mayCreateForms ? messages.managedForm.goToMyForms : messages.notFound.goHome}
          </Link>
        </MessagePage>
      </>
    )
  const { form, owner } = shared
  return (
    <Template
      form={form}
      trial={sharedTrialAddress(code)}
      action={text.copy}
      help={text.copyHelp}
      read={mayCreateForms ? (title) => copyOf(form, title) : undefined}
    >
      <p>
        {text.sharedBy} <strong>{owner}</strong>.{' '}
        {text.size(questionsOf(form.pages).length, form.pages.length)}
      </p>
    </Template>
  )
}

interface Props {
  form: Form
  back?: ReactNode
  /** The page to try it. */
  trial: string
  /** What the button says. */
  action: string
  help: string
  /** What is created. Nothing if who looks at it may not create forms. */
  read: ((title: string) => Form) | undefined
  /** What is said of it, after its title. */
  children: ReactNode
}

/** A form as who answers would see it, and the way to begin another one with it. */
function Template({ form, back, trial, action, help, read, children }: Props) {
  const institution = useInstitution()
  const title = form.title.trim()
  return (
    <main className="page preview preview--wide">
      <title>{`${title} · ${institution}`}</title>
      {back}
      <div className="template">
        <div className="template__what">
          <h1 className="toolbar__title">{title}</h1>
          {children}
        </div>
        {read ? (
          <TitleToCreate
            className="template__use"
            label={text.name}
            help={help}
            action={action}
            proposed={title}
            read={read}
          />
        ) : (
          <div className="notice notice--changed">
            <p>{text.mayNotCopy}</p>
          </div>
        )}
      </div>
      <PreviewFrame address={trial} title={title} />
    </main>
  )
}
