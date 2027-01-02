import type { LinkedSubmission } from '@kaduforms/api'
import { Link } from 'react-router'

interface Props {
  follows?: LinkedSubmission | undefined
  followedBy?: LinkedSubmission[] | undefined
  text: { follows: string; followedBy: string }
  /** Where each one is read, if who looks at this one can also open it. */
  addressOf?: (linked: LinkedSubmission) => string | undefined
}

/** After which one it was sent, and which ones were sent after it. */
export function LinkedTo({ follows, followedBy = [], text, addressOf }: Props) {
  const all = [
    ...(follows ? [{ said: text.follows, linked: follows }] : []),
    ...followedBy.map((linked) => ({ said: text.followedBy, linked })),
  ]
  return all.map(({ said, linked }) => {
    const { number, title, language } = linked
    const address = addressOf?.(linked)
    return (
      <p key={number} className="submission-who">
        {said}{' '}
        {address ? (
          <Link to={address} lang={language}>
            {title}
          </Link>
        ) : (
          <strong lang={language}>{title}</strong>
        )}{' '}
        {`(${number})`}
      </p>
    )
  })
}
