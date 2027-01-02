import type { SectionPage as Opened } from '@kaduforms/api'
import { Link, useLoaderData } from 'react-router'
import { Contact } from '../fill/form-card.tsx'
import { Languages } from '../fill/languages.tsx'
import { InPages } from '../words/pages.tsx'
import { useReadingIn } from '../words/reading-in.tsx'
import { FormItems } from './form-items.tsx'
import { inOrder } from './home-groups.ts'
import { useSectionLang } from './home.tsx'
import { EmptyMessage, Footer, Icon, Identity, useInstitution } from './parts.tsx'

export const SectionPage = () => (
  <InPages>
    <Section />
  </InPages>
)

/** The forms of an office, with an address of their own. */
function Section() {
  const institution = useInstitution()
  const { words, ofPage } = useReadingIn()
  const { all, contact: where, empty } = words.app.section
  const lang = useSectionLang()
  const { section, forms } = useLoaderData<Opened>()
  const { name, summary, contact } = section
  return (
    <div className="layout">
      <title>{`${name} · ${institution}`}</title>
      <header className="layout__side">
        <Link className="identity" to="/">
          <Identity />
        </Link>
        <Languages />
        <h1 className="section__name" lang={lang}>
          {name}
        </h1>
        {summary && (
          <p className="intro" lang={lang}>
            {summary}
          </p>
        )}
        {contact && (
          <dl className="form-intro__card">
            <div>
              <dt>{where}</dt>
              <dd lang={lang}>
                <Contact contact={contact} />
              </dd>
            </div>
          </dl>
        )}
        <p className="section__all">
          <Link className="back" to="/">
            <Icon name="back" />
            {all}
          </Link>
        </p>
      </header>
      <div className="layout__main">
        <main className="page">
          <section className="block" aria-labelledby="forms">
            <h2 className="block__title" id="forms">
              {words.app.home.name}
            </h2>
            {forms.length > 0 ? (
              <FormItems forms={inOrder(forms, ofPage)} />
            ) : (
              <EmptyMessage icon="list" {...empty} />
            )}
          </section>
        </main>
        <Footer />
      </div>
    </div>
  )
}
