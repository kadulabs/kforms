import type { FormList, Installation, PublishedForm } from '@kforms/api'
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
