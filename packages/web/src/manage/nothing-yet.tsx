import { canEdit } from '@kaduforms/api'
import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage } from '../pages/parts.tsx'
import { ShareAddress } from '../share/share-address.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.submissions

/** Nobody has answered: what to do so that somebody does. */
export function NothingYet() {
  const { slug, state, sees, role, isDelivered } = useManagedForm()
  if (isDelivered && state !== 'draft')
    return (
      <div className="block">
        <EmptyMessage icon="sheet" {...messages.deliveries.none}>
          {state === 'delivered' && canEdit(role) && (
            <div className="message__actions">
              <Link className="button button--primary" to={`/manage/${slug}/deliver`}>
                {messages.deliveries.add}
              </Link>
              <Link className="button" to={`/manage/${slug}/deliver/new`}>
                {messages.deliveries.one.add}
              </Link>
            </div>
          )}
        </EmptyMessage>
      </div>
    )
  return (
    <div className="block">
      {state === 'draft' ? (
        <EmptyMessage icon="inbox" title={text.draft.title} detail={text.draft.detail}>
          <Link className="button button--primary" to={`/manage/${slug}/edit`}>
            {text.draft.edit}
          </Link>
        </EmptyMessage>
      ) : (
        <EmptyMessage
          icon="inbox"
          title={sees ? text.none.ofPart : text.none.title}
          detail={sees ? messages.members.parts.youSee(sees) : text.none.detail}
        >
          <ShareAddress />
        </EmptyMessage>
      )}
    </div>
  )
}
