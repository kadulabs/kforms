import type { FormList, FormSummary } from '@kaduforms/api'
import { translated } from '@kaduforms/core'
import { Link, useLoaderData } from 'react-router'
import { Languages } from '../fill/languages.tsx'
import { languageOf } from '../words/choice.ts'
import { InPages } from '../words/pages.tsx'
import { useReadingIn } from '../words/reading-in.tsx'
import { Footer, Icon, Identity, useInstitution } from './parts.tsx'

export const Home = () => (
  <InPages>
    <Forms />
  </InPages>
)

function Forms() {
  const institution = useInstitution()
  const { words, ofPage } = useReadingIn()
  const { name, intro, own, goToOwn, manage, goToManage, empty } = words.app.home
  // Each one in the language in which it is going to be opened, that can be another one.
  const forms = useLoaderData<FormList>()
    .forms.map((form) => translated<FormSummary>(form, languageOf(form)))
    .toSorted((one, other) => one.title.localeCompare(other.title, ofPage))
  return (
    <div className="layout">
      <title>{`${name} · ${institution}`}</title>
      <header className="layout__side">
        <h1 className="identity identity--home">
          <Identity />
        </h1>
        <Languages />
        <p className="intro">{intro}</p>
        <p className="intro">
          {own} <Link to="/sent">{goToOwn}</Link>.
        </p>
        <p className="intro">
          {manage} <Link to="/manage">{goToManage}</Link>.
        </p>
      </header>
      <div className="layout__main">
        <main className="page">
          <section className="block" aria-labelledby="forms">
            <h2 className="block__title" id="forms">
              {name}
            </h2>
            {forms.length > 0 ? (
              <ul className="form-list">
                {forms.map(({ slug, language, title, summary }) => (
                  <li
                    key={slug}
                    className="form-list__item"
                    lang={language === ofPage ? undefined : language}
                  >
                    <Link className="form-list__link" to={`/${slug}`}>
                      {title}
                    </Link>
                    {summary && <p className="form-list__summary">{summary}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty">
                <div className="message">
                  <span className="empty__icon">
                    <Icon name="list" />
                  </span>
                  <p className="message__title">{empty.title}</p>
                  <p className="message__text">{empty.detail}</p>
                </div>
              </div>
            )}
          </section>
        </main>
        <Footer />
      </div>
    </div>
  )
}
