import type { Installation } from '@kforms/api'

export async function getInstallation(signal: AbortSignal): Promise<Installation> {
  const response = await fetch('/api/installation', { signal })
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return (await response.json()) as Installation
}
