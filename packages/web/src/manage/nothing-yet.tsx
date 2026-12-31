import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { EmptyMessage } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'
import { ShareAddress } from './share-address.tsx'

const text = messages.submissions

/** Nobody has answered: what to do so that somebody does. */
export function NothingYet() {
  const { slug, state } = useManagedForm()
  return (
    <div className="block">
      {state === 'draft' ? (
        <EmptyMessage icon="inbox" title={text.draft.title} detail={text.draft.detail}>
          <Link className="button button--primary" to={`/manage/${slug}/edit`}>
            {text.draft.edit}
          </Link>
        </EmptyMessage>
      ) : (
        <EmptyMessage icon="inbox" title={text.none.title} detail={text.none.detail}>
          <ShareAddress slug={slug} />
        </EmptyMessage>
      )}
    </div>
  )
}
