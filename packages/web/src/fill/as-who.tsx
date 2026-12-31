import type { Respondent } from '@kforms/api'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { ChangeAccount } from './change-account.tsx'

interface Props {
  respondent: Respondent
  /** Where to come back with another account. Nothing if it is only a trial. */
  address?: string | undefined
}

/** What is kept of who answers. It has to be known before beginning. */
export function AsWho({ respondent: { name, isAnonymous, isOnce }, address }: Props) {
  const text = useWords().fill.asWho
  return (
    <p className="as-who">
      <Icon name={isAnonymous ? 'anonymous' : 'person'} />
      <span>
        {isAnonymous ? (
          <>
            <strong>{text.anonymous}</strong> {isOnce ? text.anonymousOnce : text.anonymousDetail}
          </>
        ) : (
          <>
            {text.start} <strong>{name}</strong>
            {text.end}{' '}
            {address && (
              <ChangeAccount className="link-button" address={address}>
                {text.change}
              </ChangeAccount>
            )}
          </>
        )}
      </span>
    </p>
  )
}
