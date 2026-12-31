import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { useManagedForm } from './form-layout.tsx'

const text = messages.results

/** One by one, what all of them say together, or one question after another to correct them. */
export function Views({ current }: { current: 'table' | 'summary' | 'correct' }) {
  const { slug, isQuiz } = useManagedForm()
  const views = [
    { name: 'table', to: `/manage/${slug}` },
    { name: 'summary', to: `/manage/${slug}/results` },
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
