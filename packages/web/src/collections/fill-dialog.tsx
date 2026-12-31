import type { Collection, ManagedForm } from '@kaduforms/api'
import { useState } from 'react'
import { Confirm } from '../manage/confirm.tsx'
import { isOwn, titleOf } from '../manage/my-forms-view.ts'
import { messages } from '../messages.ts'
import { PickList } from './pick-list.tsx'

const { fill } = messages.collections
const { myForms } = messages

interface Props {
  collection: Collection
  /** The ones that are not there yet. */
  forms: ManagedForm[]
  onSave: (slugs: string[]) => Promise<void>
  onClose: () => void
}

/** To put forms in the collection that is open. */
export function FillDialog({ collection, forms, onSave, onClose }: Props) {
  const [marked, setMarked] = useState<string[]>([])
  const [problem, setProblem] = useState<string>()
  const save = async () => {
    setProblem(marked.length === 0 ? fill.choose : undefined)
    if (marked.length > 0) await onSave(marked)
  }
  return (
    <Confirm
      title={fill.title(collection.name)}
      action={fill.action(marked.length)}
      isForm
      onConfirm={save}
      onClose={onClose}
    >
      <PickList
        label={fill.forms}
        items={forms.map((form) => ({
          id: form.slug,
          name: titleOf(form),
          description: isOwn(form) ? undefined : `${myForms.of}${form.owner}`,
        }))}
        marked={marked}
        onChange={setMarked}
        find={{ label: myForms.search, none: fill.noneFound }}
        problem={problem}
      />
    </Confirm>
  )
}
