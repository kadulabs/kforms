import type { FormList, Installation, PublishedForm, Receipt, Submission } from '@kforms/api'
import { data } from 'react-router'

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
