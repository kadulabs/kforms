import type { Respondent } from '@kaduforms/api'
import { useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { ChangeAccount } from './change-account.tsx'

interface Props {
  /** Nothing if the form does not ask for the account. */
  respondent?: Respondent | undefined
  /** It came with the link that it received by email. */
  isInvited?: boolean
  /** Where to come back with another account. Nothing if it is only a trial. */
  address?: string | undefined
}

/** What is kept of who answers. It has to be known before beginning. */
export function AsWho({ respondent, isInvited = false, address }: Props) {
  const text = useWords().fill.asWho
  if (!respondent)
    return isInvited ? (
      <p className="as-who">
        <Icon name="email" />
        <span>{text.invited}</span>
      </p>
    ) : null
  const { name, isAnonymous, isOnce } = respondent
  return (
    <p className="as-who">
      <Icon name={isAnonymous ? 'anonymous' : 'person'} />
      <span>
        {isAnonymous ? (
          <>
            <strong>{text.anonymous}</strong> {isOnce ? text.anonymousOnce : text.anonymousDetail}
            {isInvited && ` ${text.invitedAnonymous}`}
          </>
        ) : (
          // Its name is kept: there is nothing else to say of who has been invited.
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
