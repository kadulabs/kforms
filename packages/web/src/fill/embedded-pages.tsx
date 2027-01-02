import type { ReactNode } from 'react'
import { useLoaderData } from 'react-router'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { NotFound, Problem } from '../pages/problem.tsx'
import { InLanguage, useTranslated, useWords } from '../words/reading-in.tsx'
import { FormFrame } from './form-frame.tsx'
import { formOf, FormPage, type Opened } from './form-page.tsx'
import { InsideAnotherWeb } from './inside.tsx'
import { SentPage } from './sent-page.tsx'

// The pages of a form that can go inside the ones of another web.

const inside = (page: ReactNode) => () => <InsideAnotherWeb>{page}</InsideAnotherWeb>

export const EmbeddedSentPage = inside(<SentPage />)
export const EmbeddedProblem = inside(<Problem />)
export const EmbeddedNotFound = inside(<NotFound />)

export function EmbeddedFormPage() {
  const opened = useLoaderData<Opened>()
  return (
    <InsideAnotherWeb>
      {asksForAccount(opened) ? (
        <InLanguage form={formOf(opened)}>
          <ApartPage {...opened} />
        </InLanguage>
      ) : (
        <FormPage />
      )}
    </InsideAnotherWeb>
  )
}

const isDelivered = ({ form }: Opened) => 'reason' in form && form.reason === 'delivered'

const asksForAccount = (opened: Opened) => {
  const { form } = opened
  if (!('reason' in form)) return Boolean(form.respondent)
  return form.reason === 'not_signed_in' || form.personId !== undefined || isDelivered(opened)
}

/** Nobody has to write the password of the university inside another web, and most browsers do not say there who has signed in. */
function ApartPage(opened: Opened) {
  const form = useTranslated(formOf(opened))
  const institution = useInstitution()
  const { embedded: text, refused } = useWords()
  // To read what is for each person is not to answer.
  const title = isDelivered(opened) ? refused.delivered.signIn.title : text.account.title
  return (
    <FormFrame form={form} part={title}>
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{title}</h2>
          <p className="message__text">{text.account.detail(institution)}</p>
          <a
            className="button button--primary"
            href={`/${opened.form.slug}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {text.openForm} <span className="visually-hidden">({text.newTab})</span>
            <Icon name="open" />
          </a>
        </div>
      </div>
    </FormFrame>
  )
}
