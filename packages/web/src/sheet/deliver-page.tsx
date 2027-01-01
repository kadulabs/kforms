import type { DeliveredSheet, DeliverySheet } from '@kaduforms/api'
import { useLoaderData } from 'react-router'
import { deliverSheet } from '../api.ts'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { type ReadDeliveries, readDeliveries } from './read-sheet.ts'
import { type Found, type Keeping, SheetPage } from './sheet-page.tsx'

const text = messages.deliveries.sheet

/** To write one for each person, in a form that nobody answers. */
export function DeliverPage() {
  const { slug } = useManagedForm()
  const { columns, notInSheet } = useLoaderData<DeliverySheet>()
  return (
    <SheetPage<ReadDeliveries>
      texts={text}
      columns={
        columns.length === 0
          ? []
          : [
              { id: '', heading: text.email, note: text.whose },
              ...columns.map(({ isRequired, ...column }) => ({
                ...column,
                ...(isRequired && { note: text.required }),
              })),
            ]
      }
      read={(file) => readDeliveries(file, columns)}
      send={async ({ columns: written, rows }, keeping) =>
        whatIsSaid(await deliverSheet(slug, { columns: written, rows, ...keeping }), keeping)
      }
    >
      {notInSheet.length > 0 && <p className="sheet-steps__detail">{text.notInSheet(notInSheet)}</p>}
    </SheetPage>
  )
}

function whatIsSaid(delivered: DeliveredSheet, { isTold }: Partial<Keeping> = {}): Found {
  const { added, changed, deliveries, withoutAccount, same, left } = delivered
  const total = added + changed
  return {
    ...delivered,
    title: text.willArrive(added, changed),
    notes: [
      ...(total === 0 ? [messages.sheet.nothing] : []),
      ...(withoutAccount > 0 ? [text.withoutAccount(withoutAccount)] : []),
      ...(total > 0 && same > 0 ? [messages.sheet.same(same)] : []),
      ...(added > 0 && left === undefined ? [text.noServer] : []),
    ],
    changes: deliveries.map(({ email, number, changed: each }) => ({
      name: email,
      note: number && text.change(number),
      changed: each,
    })),
    total,
    save: text.save(added, changed),
    saved: text.saved(added, changed, isTold),
    ...(added > 0 &&
      left !== undefined && {
        telling: {
          help: text.tellHelp(changed > 0),
          whyNot: added > left ? text.tooMany(left) : undefined,
          save: text.saveAndTell(added, changed),
        },
      }),
  }
}
