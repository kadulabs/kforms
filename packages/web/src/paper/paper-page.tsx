import { type Form, languagesOf, ownLanguageName, translated } from '@kaduforms/core'
import { Link, useLoaderData, useSearchParams } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { InLanguage } from '../words/reading-in.tsx'
import { Sheet } from './sheet.tsx'

const text = messages.share.paper

export interface OpenedPaper {
  slug: string
  form: Form
  language: string
}

/** A form as it is printed, to be answered by hand. */
export function PaperPage() {
  const { slug, form, language } = useLoaderData<OpenedPaper>()
  return (
    <div className="paper">
      {/* If it is kept as a PDF, it is the name of the file. */}
      <title>{translated(form, language).title}</title>
      <header className="paper__bar">
        <Link className="back" to={`/manage/${slug}/share`}>
          <Icon name="back" />
          {text.back}
        </Link>
        <p>{text.advice}</p>
        <Languages all={languagesOf(form)} chosen={language} />
        <button type="button" className="button button--primary" onClick={() => print()}>
          <Icon name="print" />
          {text.print}
        </button>
      </header>
      <InLanguage form={form} only={language}>
        <Sheet form={form} />
      </InLanguage>
    </div>
  )
}

function Languages({ all, chosen }: { all: string[]; chosen: string }) {
  const [, setSearch] = useSearchParams()
  if (all.length < 2) return null
  return (
    <div className="paper__language">
      <label className="question__label" htmlFor="language">
        {text.language}
      </label>
      <select
        className="input"
        id="language"
        value={chosen}
        onChange={({ target }) => setSearch({ lang: target.value }, { replace: true })}
      >
        {all.map((each) => (
          <option key={each} value={each} lang={each}>
            {ownLanguageName(each)}
          </option>
        ))}
      </select>
    </div>
  )
}
