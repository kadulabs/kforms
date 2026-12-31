import type { Joined } from '@kforms/api'
import { Link, type LoaderFunctionArgs, replace } from 'react-router'
import { joinForm, statusOf } from '../api.ts'
import { messages } from '../messages.ts'
import { MessagePage, useInstitution } from '../pages/parts.tsx'
import { sayNext } from './notice-line.tsx'

const text = messages.members

/** To open the link is enough to stay in the list of the form. What is seen is the form, or this page if the link is worth nothing. */
export async function join({ params, request }: LoaderFunctionArgs) {
  const joined = await joinForm(params.code!, request).catch((error: unknown) => {
    if (statusOf(error) !== 404) throw error
  })
  if (!joined) return null
  sayNext({ text: saidOf(joined) })
  // A draft has no submissions to see.
  throw replace(joined.isPublished ? `/manage/${joined.slug}` : '/manage')
}

function saidOf({ title: written, role, isPublished }: Joined) {
  const title = written.trim() || messages.myForms.untitled
  if (isPublished || role === 'owner') return text.joined[role]
  return role === 'editor' ? text.joined.draft(title) : text.joined.later(title)
}

export function LinkGone() {
  const institution = useInstitution()
  const { gone } = text
  return (
    <>
      <title>{`${gone.title} · ${institution}`}</title>
      <MessagePage title={gone.title} detail={gone.detail}>
        <Link className="button button--primary" to="/manage">
          {messages.managedForm.goToMyForms}
        </Link>
      </MessagePage>
    </>
  )
}
