import {
  canEdit,
  type Collection,
  type ManagedForm,
  type ManagedFormList,
  type PlacementChange,
} from '@kaduforms/api'
import { useEffect, useState } from 'react'
import { useNavigate, useRevalidator } from 'react-router'
import {
  changePlacements,
  copyCollection,
  createCollection,
  deleteCollection,
  renameCollection,
} from '../api.ts'
import { titleOf, writeFormsView } from '../manage/my-forms-view.ts'
import type { Notice } from '../manage/notice-line.tsx'
import { messages } from '../messages.ts'
import { FillDialog } from './fill-dialog.tsx'
import { NameDialog } from './name-dialog.tsx'
import { openCollectionId } from './open-collection.tsx'
import { PlaceDialog } from './place-dialog.tsx'

const text = messages.collections

/** What is asked in a dialog. */
type Asking =
  | { what: 'new' }
  | { what: 'rename' | 'copy' | 'fill'; collection: Collection }
  /** Where to put several, or in what collections one is. */
  | { what: 'place'; forms: ManagedForm[]; isToAdd: boolean }

interface Options extends Pick<ManagedFormList, 'forms' | 'collections'> {
  opened: Collection | undefined
  say: (notice: Notice | undefined) => void
  /** When some have been put in a collection, or taken out of it. */
  onPlaced: () => void
}

const isEditable = ({ role }: ManagedForm) => canEdit(role)

/** What can be done with the collections. What has to be asked is in `dialog`; the others are done, and can be undone. */
export function useCollections({ forms, collections, opened, say, onPlaced }: Options) {
  const navigate = useNavigate()
  const { revalidate } = useRevalidator()
  const [asking, setAsking] = useState<Asking>()
  const [created, setCreated] = useState<string>()
  const close = () => setAsking(undefined)
  const inside = ({ forms: slugs }: Collection) => forms.filter(({ slug }) => slugs.includes(slug))

  // It opens empty: what follows is there, and not in the button that created it.
  const isJustCreated = created !== undefined && created === opened?.id
  useEffect(() => {
    if (isJustCreated) document.getElementById(openCollectionId)?.focus()
  }, [isJustCreated])

  const orFail = async (action: () => Promise<void>) => {
    try {
      await action()
    } catch {
      say({ text: text.failed, isProblem: true })
    }
  }
  const undoable = (said: string, undo: () => Promise<unknown>): Notice => ({
    text: said,
    undo: () =>
      orFail(async () => {
        await undo()
        await revalidate()
        say({ text: text.undone })
      }),
  })
  const change = async (changes: PlacementChange, said: string) => {
    const { add, remove } = await changePlacements(changes)
    await revalidate()
    close()
    onPlaced()
    const isSame = add.length + remove.length === 0
    say(isSame ? { text: said } : undoable(said, () => changePlacements({ add: remove, remove: add })))
  }
  const open = async (id: string) => {
    await navigate(`/manage${writeFormsView({ collection: id })}`)
    close()
  }

  const takeOut = (collection: Collection, slugs: string[]) =>
    orFail(() =>
      change(
        { remove: slugs.map((form) => ({ collection: collection.id, form })) },
        text.takenOut(slugs.length, collection.name),
      ),
    )
  const remove = ({ id, name, forms: slugs }: Collection) =>
    orFail(async () => {
      await deleteCollection(id)
      await navigate('/manage')
      say(
        undoable(text.removed(name, slugs.length), async () => {
          if (!(await createCollection(name, slugs))) throw new Error('There is another one with its name')
        }),
      )
    })

  const dialogOf = (asked: Asking) => {
    switch (asked.what) {
      case 'new':
        return (
          <NameDialog
            {...text.new}
            onSave={async (name) => {
              const done = await createCollection(name)
              if (!done) return false
              say(undefined)
              await open(done.id)
              setCreated(done.id)
              return true
            }}
            onClose={close}
          />
        )
      case 'rename':
        return (
          <NameDialog
            {...text.rename}
            proposed={asked.collection.name}
            onSave={async (name) => {
              if (!(await renameCollection(asked.collection.id, name))) return false
              await revalidate()
              close()
              return true
            }}
            onClose={close}
          />
        )
      case 'copy': {
        const { id, name: original } = asked.collection
        const all = inside(asked.collection)
        const copied = all.filter(isEditable).length
        return (
          <NameDialog
            {...text.copy}
            detail={text.copy.detail(original, copied, all.length - copied)}
            proposed={text.copy.name(original)}
            onSave={async (name) => {
              const done = await copyCollection(id, name)
              if (!done) return false
              await open(done.id)
              say({ text: text.copied(done.copied, done.left) })
              return true
            }}
            onClose={close}
          />
        )
      }
      case 'fill': {
        const { id, name } = asked.collection
        return (
          <FillDialog
            collection={asked.collection}
            forms={forms.filter(({ slug }) => !asked.collection.forms.includes(slug))}
            onSave={(slugs) =>
              change({ add: slugs.map((form) => ({ collection: id, form })) }, text.put(slugs.length, [name]))
            }
            onClose={close}
          />
        )
      }
      case 'place':
        return (
          <PlaceDialog
            collections={collections}
            forms={asked.forms}
            isToAdd={asked.isToAdd}
            onCreate={async (name) => {
              const done = await createCollection(name)
              // It is there, even if in the end nothing is put in it.
              if (done) await revalidate()
              return done?.id
            }}
            onSave={async (changes, names) => {
              if (changes.add!.length + changes.remove!.length === 0) return close()
              const said = asked.isToAdd
                ? text.put(asked.forms.length, names)
                : text.isNowIn(titleOf(asked.forms[0]!), names)
              await change(changes, said)
            }}
            onClose={close}
          />
        )
    }
  }
  return {
    ask: setAsking,
    dialog: asking && dialogOf(asking),
    takeOut,
    remove,
    /** If there is something to put in it, and something that can be copied. */
    canFill: opened !== undefined && opened.forms.length < forms.length,
    canCopy: opened !== undefined && inside(opened).some(isEditable),
  }
}
