import type { FormList } from '@kaduforms/api'
import { Link, useLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { Footer, Icon, Identity, useInstitution } from './parts.tsx'

export function Home() {
  const institution = useInstitution()
  const { forms } = useLoaderData<FormList>()
  const { name, intro, own, goToOwn, manage, goToManage, empty } = messages.home
  return (
    <div className="layout">
      <title>{`${name} · ${institution}`}</title>
      <header className="layout__side">
        <h1 className="identity identity--home">
          <Identity />
        </h1>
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
                {forms.map(({ slug, title, summary }) => (
                  <li key={slug} className="form-list__item">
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
