import {
  byChange,
  byDate,
  byLanguage,
  byPersonEmail,
  byPersonName,
  type SubmissionTable,
} from '@kaduforms/api'
import { useState } from 'react'
import { PickList } from '../collections/pick-list.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Confirm } from './confirm.tsx'
import { useManagedForm } from './form-layout.tsx'

const text = messages.submissions

/** The ones that are only there if they have something. */
export const extraColumns = (
  { hasChanges, hasPeople, hasLanguages, hasEmails }: SubmissionTable,
  /** Nobody sends them: it is said whose they are. */
  isDelivered: boolean,
) => [
  ...(hasChanges ? [{ id: byChange, label: text.changedAt }] : []),
  ...(hasPeople
    ? [
        { id: byPersonName, label: isDelivered ? messages.deliveries.to : text.personName },
        {
          id: byPersonEmail,
          label: isDelivered
            ? messages.deliveries.sheet.email
            : hasEmails
              ? text.senderEmail
              : text.personEmail,
        },
      ]
    : []),
  ...(hasLanguages ? [{ id: byLanguage, label: text.language }] : []),
]

/** The ones that can be hidden. The number, the state and the score are always there. */
const offeredIn = (table: SubmissionTable, isDelivered: boolean) => [
  { id: byDate, name: text.date },
  ...extraColumns(table, isDelivered).map(({ id, label }) => ({ id, name: label })),
  ...table.columns.map(({ id, label, isOfTeam }) => ({
    id,
    name: label,
    description: isOfTeam ? text.ofTeam : undefined,
  })),
]

interface Props {
  table: SubmissionTable
  /** It keeps the ones that are not going to be seen. */
  onHide: (hidden: string[]) => Promise<void>
}

/** To choose which columns of the table are seen. */
export function ColumnsButton({ table, onHide }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const offered = offeredIn(table, useManagedForm().isDelivered)
  const shown = offered.filter(({ id }) => !table.hidden.includes(id))
  return (
    <>
      <button
        type="button"
        className="button toolbar__columns"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <Icon name="columns" />
        {text.columns.action}
        {shown.length < offered.length && (
          <span className="toolbar__more toolbar__count">
            {text.columns.shown(shown.length, offered.length)}
          </span>
        )}
      </button>
      {isOpen && (
        <ColumnsDialog
          offered={offered}
          shown={shown.map(({ id }) => id)}
          onSave={async (marked) => {
            // What is hidden and is not there now still is, if it comes back.
            const gone = table.hidden.filter((column) => !offered.some(({ id }) => id === column))
            await onHide([...gone, ...offered.map(({ id }) => id).filter((id) => !marked.includes(id))])
            setIsOpen(false)
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}

interface DialogProps {
  offered: ReturnType<typeof offeredIn>
  shown: string[]
  onSave: (marked: string[]) => Promise<void>
  onClose: () => void
}

function ColumnsDialog({ offered, shown, onSave, onClose }: DialogProps) {
  const [marked, setMarked] = useState(shown)
  const { title, detail, save, search, noneFound, all } = text.columns
  return (
    <Confirm
      title={title}
      detail={detail}
      action={save}
      isForm
      onConfirm={() => onSave(marked)}
      onClose={onClose}
    >
      <PickList
        label={title}
        items={offered}
        marked={marked}
        onChange={setMarked}
        find={{ label: search, none: noneFound }}
        all={all}
        problem={undefined}
      />
    </Confirm>
  )
}
