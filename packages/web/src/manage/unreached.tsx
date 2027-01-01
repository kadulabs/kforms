import type { SubmissionTable } from '@kaduforms/api'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { useManagedForm } from './form-layout.tsx'

const text = messages.deliveries.unreached

/** The ones whose person could not be told by email that there is something for it. */
export function Unreached({ total, first }: NonNullable<SubmissionTable['unreached']>) {
  const { slug } = useManagedForm()
  return (
    <div className="notice notice--problem unreached">
      <p>{text.title(total)}</p>
      <ul>
        {first.map(({ number, email, failure }) => (
          <li key={number}>
            <Link to={`/manage/${slug}/submissions/${number}`}>{email}</Link>{' '}
            <span>{messages.invitations.failures[failure]}</span>
          </li>
        ))}
      </ul>
      {total > first.length && <p>{text.others(total - first.length)}</p>}
    </div>
  )
}
