import { expect } from '@playwright/test'
import { lastEmailTo } from '../packages/server/test/mailbox.ts'

/** What somebody has received, when it arrives. Not the one that it already had. */
export async function emailTo(address: string, subject: string, earlier?: string) {
  const last = () => lastEmailTo(address, subject)
  await expect.poll(async () => (await last())?.ID ?? earlier, { timeout: 15_000 }).not.toBe(earlier)
  return (await last())!
}
