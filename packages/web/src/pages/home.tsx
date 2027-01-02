import type { FormList, Section } from '@kaduforms/api'
import { Link, useLoaderData, useSearchParams } from 'react-router'
import { Languages } from '../fill/languages.tsx'
import { InPages } from '../words/pages.tsx'
import { useReadingIn } from '../words/reading-in.tsx'
import { FormItems } from './form-items.tsx'
import { fewForms, type Group, groupForms } from './home-groups.ts'
import { EmptyMessage, Footer, Identity, useInstallation } from './parts.tsx'
import { longestSearch, SearchBox } from './search-box.tsx'

export const Home = () => (
  <InPages>
    <Forms />
  </InPages>
)

const searchAddress = (search: string) => (search ? `?${new URLSearchParams({ search })}` : '')

function Forms() {
  const { institution } = useInstallation()
  const { words } = useReadingIn()
  const { name, intro, own, goToOwn, manage, goToManage } = words.app.home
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
        <Groups />
        <Footer />
      </div>
    </div>
  )
}

/** What is said of a section is not translated. */
export function useSectionLang() {
  const { ofPage } = useReadingIn()
  const [own] = useInstallation().languages
  return own === ofPage ? undefined : own
}

function SectionGroup({ section: { slug, name, summary }, forms, total }: Group & { section: Section }) {
  const { seeAll, ofSection } = useReadingIn().words.app.home
  const lang = useSectionLang()
  const address = `/section/${slug}`
  const id = `section-${slug}`
  return (
    <section className="block block--short" aria-labelledby={id}>
      <div className="block__title home__section" lang={lang}>
        <h2 id={id}>
          <Link to={address}>{name}</Link>
        </h2>
        {summary && <p>{summary}</p>}
      </div>
      <FormItems forms={forms} />
      {forms.length < total && (
        <p className="home__all">
          <Link to={address}>
            {seeAll(total)}
            <span className="visually-hidden">{ofSection(name)}</span>
          </Link>
        </p>
      )}
    </section>
  )
}

function Groups() {
  const { words, ofPage } = useReadingIn()
  const { name, others, search: toSearch, found, notFound, empty } = words.app.home
  const list = useLoaderData<FormList>()
  const asked = useSearchParams()[0].get('search') ?? ''
  const canSearch = list.forms.length > fewForms
  const search = canSearch ? asked.slice(0, longestSearch) : ''
  const groups = groupForms(list, search, ofPage)
  const total = groups.reduce((sum, group) => sum + group.total, 0)
  return (
    <main className="page page--home">
      {canSearch && (
        <div className="home__search">
          <SearchBox search={search} label={toSearch} addressOf={searchAddress} />
          <p role="status">
            {search && (total > 0 ? found(total) : <span className="visually-hidden">{notFound.title}</span>)}
          </p>
        </div>
      )}
      {groups.map(({ section, ...group }) =>
        section ? (
          <SectionGroup key={section.slug} section={section} {...group} />
        ) : (
          <section key="" className="block block--short" aria-labelledby="forms">
            <h2 className="block__title" id="forms">
              {list.sections.length > 0 ? others : name}
            </h2>
            <FormItems forms={group.forms} />
          </section>
        ),
      )}
      {groups.length === 0 && (
        <div className="block">
          <EmptyMessage icon="list" {...(search ? notFound : empty)} />
        </div>
      )}
    </main>
  )
}
