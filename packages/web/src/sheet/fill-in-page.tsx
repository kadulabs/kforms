import type { FilledSheet, TeamSheet } from '@kaduforms/api'
import { useLoaderData } from 'react-router'
import { fillInSheet } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { type ReadSheet, readSheet } from './read-sheet.ts'
import { type Found, SheetPage } from './sheet-page.tsx'

const text = messages.teamSheet
/** The ones that are named. */
const mostNamed = 10

/** To fill in what is of the unit in many submissions at once. */
export function FillInPage() {
  const { slug } = useManagedForm()
  const { columns } = useLoaderData<TeamSheet>()
  return (
    <SheetPage<ReadSheet>
      texts={text}
      columns={columns.map(({ isTold, ...column }) => ({ ...column, ...(isTold && { note: text.told }) }))}
      read={(file) => readSheet(file, columns)}
      send={async (sheet, keeping) => {
        const { columns: written, rows } = sheet
        return whatIsSaid(
          await fillInSheet(slug, { columns: written, rows, ...(keeping && { seen: keeping.seen }) }),
          sheet,
        )
      }}
    />
  )
}

function whatIsSaid(filled: FilledSheet, { withoutNumber }: ReadSheet): Found {
  const { total, same, unknown, changes, problems } = filled
  return {
    ...filled,
    title: text.willChange(total),
    notes: [
      ...(total === 0 ? [messages.sheet.nothing] : []),
      ...(unknown.length > 0 ? [text.unknown(unknown.slice(0, mostNamed), unknown.length - mostNamed)] : []),
      ...(withoutNumber > 0 ? [text.withoutNumber(withoutNumber)] : []),
      ...(total > 0 && same > 0 ? [messages.sheet.same(same)] : []),
    ],
    changes: changes.map(({ number, changed }) => ({ name: number, changed })),
    problems: problems.map(({ number, ...problem }) => ({ ...problem, of: number })),
    save: text.save(total),
    saved: text.saved(total),
  }
}
