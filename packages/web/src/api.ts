import type {
  FormList,
  Installation,
  ManagedForm,
  ManagedFormList,
  ManagedSubmission,
  MemberList,
  Next,
  PublishedForm,
  Receipt,
  Session,
  Submission,
  SubmissionTable,
} from '@kforms/api'
import { data, redirectDocument } from 'react-router'
import { readView, type View, writeView } from './manage/view.ts'

/** Nobody should wait more than this without knowing what happens. */
const longestWait = 30_000

/** What is thrown arrives to the page of the problem, with its status. */
async function bodyOf<Body>(response: Response): Promise<Body> {
  if (response.ok) return (await response.json()) as Body
  // Nobody is going to read it, and until then the browser would be waiting.
  await response.body?.cancel()
  throw data(null, { status: response.status })
}

const get = async <Body>(path: string, signal: AbortSignal) => bodyOf<Body>(await fetch(path, { signal }))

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
  return bodyOf(response)
}

/** What changes something. It fails if it could not be done. If the session has ended, the browser goes to sign in. */
async function change<Body>(method: string, path: string, body?: object): Promise<Body> {
  const response = await fetch(path, {
    method,
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(longestWait),
  })
  if (response.status === 401) location.assign(signInAddress(location.href))
  return bodyOf(response)
}

export const signInAddress = (page: string) => {
  const { pathname, search } = new URL(page, location.href)
  return `/api/sign-in?${new URLSearchParams({ to: pathname + search })}`
}
export const getSession = (request: Request) => getSignedIn<Session>('/api/session', request)
export const getManagedForms = (request: Request) =>
  getSignedIn<ManagedFormList>('/api/manage/forms', request)

const addressOf = (slug: string) => `/api/manage/forms/${encodeURIComponent(slug)}`
export const getManagedForm = (slug: string, request: Request) =>
  getSignedIn<ManagedForm>(addressOf(slug), request)
/** What the address of the page says. */
const viewOf = ({ url }: Request) => writeView(readView(new URL(url).searchParams))
export const getSubmissions = (slug: string, request: Request) =>
  getSignedIn<SubmissionTable>(`${addressOf(slug)}/submissions${viewOf(request)}`, request)
export const getSubmission = (slug: string, number: string, request: Request) =>
  getSignedIn<ManagedSubmission>(
    `${addressOf(slug)}/submissions/${encodeURIComponent(number)}${viewOf(request)}`,
    request,
  )
export const getMembers = (slug: string, request: Request) =>
  getSignedIn<MemberList>(`${addressOf(slug)}/members`, request)
export const addMember = (slug: string, email: string) =>
  change<MemberList>('POST', `${addressOf(slug)}/members`, { email })
export const removeMember = (slug: string, id: string) =>
  change<MemberList>('DELETE', `${addressOf(slug)}/members/${id}`)

/** The dates of the file are the ones that are seen in the page. */
export function downloadAddress(slug: string, extension: string, view: View): string {
  const query = new URLSearchParams(writeView({ ...view, page: 1 }))
  query.set('timeZone', Intl.DateTimeFormat().resolvedOptions().timeZone)
  return `${addressOf(slug)}/submissions.${extension}?${query}`
}

/** Where to go then: the identity service, to close its session too. */
export async function signOut(): Promise<string> {
  const response = await fetch('/api/sign-out', { method: 'POST' })
  return response.ok ? ((await response.json()) as Next).next : '/'
}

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
