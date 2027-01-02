import { seesSubmissions } from '@kaduforms/api'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { useManagedForm } from './form-layout.tsx'

const text = messages.results

/** One by one, what all of them say together, or one question after another to correct them. Nothing if there is only one way. */
export function Views({ current }: { current: 'table' | 'summary' | 'missing' | 'correct' }) {
  const { slug, isQuiz, isExpecting, role } = useManagedForm()
  if (!seesSubmissions(role)) return null
  const views = [
    { name: 'table', to: `/manage/${slug}` },
    { name: 'summary', to: `/manage/${slug}/results` },
    // Of only some of the submissions, it would say that the others are missing.
    ...(isExpecting && role !== 'partial'
      ? [{ name: 'missing', to: `/manage/${slug}/missing` } as const]
      : []),
    ...(isQuiz ? [{ name: 'correct', to: `/manage/${slug}/correct` } as const] : []),
  ] as const
  return (
    <nav className="views" aria-label={text.views}>
      {views.map(({ name, to }) => (
        <Link key={name} to={to} aria-current={name === current ? 'page' : undefined}>
          {text[name]}
        </Link>
      ))}
    </nav>
  )
}
