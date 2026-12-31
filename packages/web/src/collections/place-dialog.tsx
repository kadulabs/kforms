import {
  type Collection,
  longestCollectionName,
  type ManagedForm,
  type PlacementChange,
} from '@kaduforms/api'
import { useId, useRef, useState } from 'react'
import { Confirm } from '../manage/confirm.tsx'
import { titleOf } from '../manage/my-forms-view.ts'
import { messages } from '../messages.ts'
import { PickList, Problem } from './pick-list.tsx'

const text = messages.collections
const { place } = text

interface Props {
  collections: Collection[]
  forms: ManagedForm[]
  /** They are only added. If not, it is one, and it is also taken out of where it was. */
  isToAdd: boolean
  /** It returns nothing if there is already one with that name. */
  onCreate: (name: string) => Promise<string | undefined>
  /** With the names of where they are now. */
  onSave: (change: PlacementChange, names: string[]) => Promise<void>
  onClose: () => void
}

const placementsOf = (ids: string[], slugs: string[]) =>
  ids.flatMap((collection) => slugs.map((form) => ({ collection, form })))

/** In what collections a form is, or where to put several. */
export function PlaceDialog({ collections, forms, isToAdd, onCreate, onSave, onClose }: Props) {
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  const slugs = forms.map(({ slug }) => slug)
  const thereIn = (collection: Collection) => collection.forms.filter((slug) => slugs.includes(slug)).length
  const [had] = useState(() =>
    isToAdd ? [] : collections.filter((one) => thereIn(one) > 0).map((one) => one.id),
  )
  // The ones where it is go first, and nothing moves while it is being marked.
  const [list, setList] = useState(() => [
    ...collections.filter((one) => had.includes(one.id)),
    ...collections.filter((one) => !had.includes(one.id)),
  ])
  const [marked, setMarked] = useState(had)
  const [problem, setProblem] = useState<string>()
  const [wrong, setWrong] = useState<string>()

  /** The one that is written, already marked. It returns what there is then, or nothing if it is not created. */
  const create = async () => {
    const name = field.current!.value.trim()
    const refuse = (what: string) => {
      setWrong(what)
      field.current!.focus()
    }
    setWrong(undefined)
    setProblem(undefined)
    if (!name) return refuse(text.missing)
    try {
      const created = await onCreate(name)
      if (!created) return refuse(text.taken)
      field.current!.value = ''
      const next = { list: [{ id: created, name, forms: [] }, ...list], marked: [created, ...marked] }
      setList(next.list)
      setMarked(next.marked)
      return next
    } catch {
      return refuse(text.notCreated)
    }
  }
  const save = async () => {
    setProblem(undefined)
    // Somebody writes its name and does not press the button beside it.
    const next = field.current!.value.trim() ? await create() : { list, marked }
    if (!next) return
    if (isToAdd && next.marked.length === 0) return setProblem(place.choose)
    await onSave(
      {
        add: placementsOf(
          next.marked.filter((one) => !had.includes(one)),
          slugs,
        ),
        remove: placementsOf(
          had.filter((one) => !next.marked.includes(one)),
          slugs,
        ),
      },
      next.list.filter((one) => next.marked.includes(one.id)).map(({ name }) => name),
    )
  }
  const total = forms.length
  return (
    <Confirm
      title={isToAdd ? place.several(total) : text.of(titleOf(forms[0]!))}
      detail={isToAdd ? place.severalDetail(total) : place.one}
      action={isToAdd ? place.put : place.save}
      isForm
      onConfirm={save}
      onClose={onClose}
    >
      {list.length > 0 && (
        <PickList
          label={text.title}
          items={list.map((one) => {
            const there = isToAdd ? thereIn(one) : 0
            return { ...one, description: there > 0 ? place.already(there, total) : undefined }
          })}
          marked={marked}
          onChange={setMarked}
          find={{ label: place.search, none: place.noneFound }}
          problem={problem}
        />
      )}
      <div className={`picklist__new ${wrong ? 'question--error' : ''}`}>
        <label className="question__label" htmlFor={id}>
          {list.length > 0 ? place.other : text.new.title}
        </label>
        <div className="add__line">
          <input
            ref={field}
            className="input"
            id={id}
            type="text"
            maxLength={longestCollectionName}
            autoComplete="off"
            placeholder={text.name}
            aria-invalid={wrong ? true : undefined}
            aria-describedby={wrong && `${id}-wrong`}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              void create()
            }}
          />
          <button type="button" className="button" onClick={() => void create()}>
            {place.create}
          </button>
        </div>
        {wrong && <Problem id={`${id}-wrong`} text={wrong} />}
      </div>
    </Confirm>
  )
}
