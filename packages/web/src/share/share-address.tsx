import { canEdit } from '@kaduforms/api'
import { Link } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { AddressField } from './copy.tsx'

const text = messages.share

export const addressOf = (slug: string) => `${location.origin}/${slug}`

/** The address of the form, to send it to who has to answer it, and the way to the other ways. */
export function ShareAddress() {
  const { slug, role } = useManagedForm()
  return (
    <div className="share-address">
      <AddressField label={text.addressOfForm} value={addressOf(slug)} done={text.copiedAddress} />
      {canEdit(role) && (
        <Link className="share__more" to={`/manage/${slug}/share`}>
          {text.more}
        </Link>
      )}
    </div>
  )
}
