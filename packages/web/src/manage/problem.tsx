import type { ManagedForm } from '@kaduforms/api'
import { isRouteErrorResponse, Link, useParams, useRouteError } from 'react-router'
import { messages } from '../messages.ts'
import { MessagePage } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'
import { usePerson } from './layout.tsx'
import { HiddenSubmissions } from './stopped.tsx'

const text = messages.managedForm

/** What could not be shown, without losing what is around. */
export function ManageProblem() {
  const error = useRouteError()
  const { email } = usePerson()
  const form = useManagedForm() as ManagedForm | undefined
  const status = isRouteErrorResponse(error) ? error.status : undefined
  if (status === 404) return <SubmissionNotFound />
  if (status === 403 && form?.stopped?.hidesSubmissions) return <HiddenSubmissions />
  if (status === 403)
    return (
      <MessagePage title={text.notShared.title} detail={text.notShared.detail(email)}>
        <Link className="button button--primary" to="/manage">
          {text.goToMyForms}
        </Link>
      </MessagePage>
    )
  const { title, detail, retry } = messages.loadError
  return (
    <MessagePage title={title} detail={detail}>
      <button type="button" className="button" onClick={() => location.reload()}>
        {retry}
      </button>
    </MessagePage>
  )
}

/** An address that is not well written. */
export function SubmissionNotFound() {
  const { slug } = useParams()
  const { title, detail, goBack } = messages.submission.notFound
  return (
    <MessagePage title={title} detail={detail}>
      <Link className="button button--primary" to={`/manage/${slug}`}>
        {goBack}
      </Link>
    </MessagePage>
  )
}
