import type {
  FormList,
  Installation,
  ManagedFormList,
  Next,
  PublishedForm,
  Receipt,
  Session,
  Submission,
} from '@kforms/api'
import { data, redirectDocument } from 'react-router'

/** What is thrown arrives to the page of the problem, with its status. */
async function get<Body>(path: string, signal: AbortSignal): Promise<Body> {
  const response = await fetch(path, { signal })
  if (!response.ok) throw data(null, { status: response.status })
  return (await response.json()) as Body
}

export const getInstallation = (signal: AbortSignal) => get<Installation>('/api/installation', signal)
export const getForms = (signal: AbortSignal) => get<FormList>('/api/forms', signal)
export const getForm = (slug: string, signal: AbortSignal) =>
  get<PublishedForm>(`/api/forms/${encodeURIComponent(slug)}`, signal)

/** What needs somebody who has signed in. Without it, the browser goes to sign in, and comes back to the same page. */
async function getSignedIn<Body>(path: string, { signal, url }: Request): Promise<Body> {
  const response = await fetch(path, { signal })
  // If it has just failed, to try it again without saying anything could never end.
  const hasFailed = new URL(url).searchParams.get('sign-in') === 'failed'
  if (response.status === 401 && !hasFailed) throw redirectDocument(signInAddress(url))
  if (!response.ok) throw data(null, { status: response.status })
  return (await response.json()) as Body
}

export const signInAddress = (page: string) => {
  const { pathname, search } = new URL(page, location.href)
  return `/api/sign-in?${new URLSearchParams({ to: pathname + search })}`
}
export const getSession = (request: Request) => getSignedIn<Session>('/api/session', request)
export const getManagedForms = (request: Request) =>
  getSignedIn<ManagedFormList>('/api/manage/forms', request)

/** Where to go then: the identity service, to close its session too. */
export async function signOut(): Promise<string> {
  const response = await fetch('/api/sign-out', { method: 'POST' })
  return response.ok ? ((await response.json()) as Next).next : '/'
}

/** Nobody should wait more than this without knowing what happens. */
const longestWait = 30_000

/** The receipt, or the status of what is wrong. It fails if there is no answer. */
export async function sendSubmission(slug: string, submission: Submission): Promise<Receipt | number> {
  const response = await fetch(`/api/forms/${encodeURIComponent(slug)}/submissions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(submission),
    signal: AbortSignal.timeout(longestWait),
  })
  return response.ok ? ((await response.json()) as Receipt) : response.status
}
