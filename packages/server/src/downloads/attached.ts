import type { SentFile } from '@kaduforms/core'
import type { Database } from '../database.ts'
import { contentOf, crcsOf } from '../files.ts'
import { filesOf } from '../received.ts'
import type { Download } from './index.ts'
import type { Entry } from './zip.ts'

/** Each file, in the folder of its submission, and with the question that asked for it in its name. They can be only the ones of a question. */
export async function listAttached(
  database: Database,
  formId: string,
  { table, submissions, localTime }: Omit<Download, 'slug'>,
  only?: string,
): Promise<Entry[]> {
  const sent = submissions.map((submission) => ({
    folder: submission.number,
    date: localTime(submission.changedAt ?? submission.submittedAt),
    files: filesOf(table, submission).filter(({ question }) => !only || question === only),
  }))
  return entriesOf(database, await crcsOf(database, { formId }), sent)
}

/** What has been attached to one submission. */
export interface Attached {
  folder: string
  date: string
  files: { label: string; file: SentFile }[]
}

export function entriesOf(database: Database, crcs: Map<string, number>, sent: Attached[]): Entry[] {
  return sent.flatMap(({ folder, date, files }) => {
    const used = new Set<string>()
    return files.flatMap(({ label, file: { id, name, size } }) => {
      const crc = crcs.get(id)
      // Its submission has been changed since the table was read.
      if (crc === undefined) return []
      const path = `${folder}/${freeName(`${inName(label, 40)} - ${inName(name)}`, used)}`
      return { path, size, crc, date, content: () => contentOf(database, id) }
    })
  })
}

/** What every system admits: https://learn.microsoft.com/windows/win32/fileio/naming-a-file */
export const inName = (text: string, longest = 140) =>
  [...text.replaceAll(/[<>:"/\\|?*\p{C}]/gu, '')]
    .slice(0, longest)
    .join('')
    .trim()
    .replace(/[. ]+$/, '') || 'fichero'

/** For Windows and macOS, `Carta.pdf` and `carta.pdf` are the same one. */
function freeName(name: string, used: Set<string>): string {
  const [, start, ending = ''] = /^(.+?)(\.[^. ]+)?$/su.exec(name)!
  let free = name
  for (let times = 2; used.has(free.toLowerCase()); times++) free = `${start} (${times})${ending}`
  used.add(free.toLowerCase())
  return free
}
