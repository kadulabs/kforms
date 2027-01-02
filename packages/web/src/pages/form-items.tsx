import type { FormSummary } from '@kaduforms/api'
import { Link } from 'react-router'
import { useReadingIn } from '../words/reading-in.tsx'

/** Forms to open, each one in the language in which it is going to be read, that can be another one. */
export function FormItems({ forms }: { forms: FormSummary[] }) {
  const { ofPage } = useReadingIn()
  return (
    <ul className="form-list">
      {forms.map(({ slug, language, title, summary }) => (
        <li key={slug} className="form-list__item" lang={language === ofPage ? undefined : language}>
          <Link className="form-list__link" to={`/${slug}`}>
            {title}
          </Link>
          {summary && <p className="form-list__summary">{summary}</p>}
        </li>
      ))}
    </ul>
  )
}
