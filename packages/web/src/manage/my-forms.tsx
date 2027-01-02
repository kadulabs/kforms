import type { Handover, ManagedFormList } from '@kaduforms/api'
import { Link, useLoaderData, useSearchParams } from 'react-router'
import { EmptyCollection, OpenCollection } from '../collections/open-collection.tsx'
import { Picked } from '../collections/picked.tsx'
import { Shelf, ShelfField } from '../collections/shelf.tsx'
import { useCollections } from '../collections/use-collections.tsx'
import { usePicking } from '../collections/use-picking.ts'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon, useInstitution } from '../pages/parts.tsx'
import { dayBefore } from '../when.ts'
import { FormsTable } from './forms-table.tsx'
import { usePerson } from './layout.tsx'
import { findForms, kindsOf, readFormsView, writeFormsView } from './my-forms-view.ts'
import { NoticeLine, useNotice } from './notice-line.tsx'
import { SearchBox } from '../pages/search-box.tsx'

const text = messages.myForms
const { pick } = messages.collections
/** With these, or fewer, all of them are seen at once. */
const fewForms = 7

/** The forms that somebody has created or can see. */
export function MyForms() {
  const institution = useInstitution()
  const { forms, trashed, handovers, collections } = useLoaderData<ManagedFormList>()
  const [notice, setNotice] = useNotice()
  const { mayCreateForms } = usePerson()
  const asked = readFormsView(useSearchParams()[0])
  const opened = collections.find(({ id }) => id === asked.collection)
  const { collection: _unknown, ...others } = asked
  // It may be of another person, or not be there any more.
  const view = opened ? asked : others
  const { search, ...without } = view
  const shown = search ? undefined : opened
  const found = findForms(forms, view, opened)

  const picking = usePicking(writeFormsView(without), forms)
  const { picked } = picking
  const { ask, dialog, takeOut, remove, canFill, canCopy } = useCollections({
    forms,
    collections,
    opened: shown,
    say: setNotice,
    onPlaced: picking.stop,
  })
  const isPicking = picked !== undefined
  const hasShelf = kindsOf(forms).length > 1 || collections.length > 0 || forms.length > fewForms
  const shelf = { forms, collections, view, onCreate: () => ask({ what: 'new' }) }
  const fill = shown && canFill ? () => ask({ what: 'fill', collection: shown }) : undefined
  const isAll = isPicking && found.length > 0 && found.every(({ slug }) => picked.includes(slug))
  return (
    <main className="page page--list">
      <title>{`${messages.manage.myForms} · ${institution}`}</title>
      <div className="toolbar">
        <h1 className="toolbar__title">
          {messages.manage.myForms}
          {forms.length > 0 && <span className="toolbar__count"> {forms.length}</span>}
        </h1>
        {(forms.length > fewForms || search) && (
          <SearchBox
            search={search}
            label={text.search}
            addressOf={(written) => writeFormsView({ ...view, search: written })}
          />
        )}
        {hasShelf && forms.length > 0 && !isPicking && (
          <button
            ref={picking.starter}
            type="button"
            className="link-button toolbar__link"
            onClick={picking.start}
          >
            <Icon name="several" />
            {pick.start}
          </button>
        )}
        {trashed > 0 && (
          <Link className="toolbar__link" to="/manage/trash">
            <Icon name="remove" />
            {messages.trash.title} <span className="toolbar__count">{trashed}</span>
          </Link>
        )}
        {mayCreateForms && forms.length > 0 && <CreateForm collection={shown?.id} />}
      </div>
      <NoticeLine notice={notice} say={setNotice} />
      {handovers.map((handover) => (
        <Offered key={handover.slug} handover={handover} />
      ))}
      {forms.length > 0 ? (
        <div className="shelves">
          {hasShelf && <Shelf {...shelf} />}
          <div className="shelf__forms" ref={picking.list}>
            {hasShelf && <ShelfField {...shelf} />}
            <p className="visually-hidden" role="status">
              {search && text.found(found.length)}
            </p>
            <div className="block">
              {shown && (
                <OpenCollection
                  key={shown.id}
                  collection={shown}
                  onFill={shown.forms.length > 0 ? fill : undefined}
                  onRename={() => ask({ what: 'rename', collection: shown })}
                  onCopy={
                    mayCreateForms && canCopy ? () => ask({ what: 'copy', collection: shown }) : undefined
                  }
                  onRemove={() => void remove(shown)}
                  isPicking={isPicking}
                />
              )}
              {found.length > 0 ? (
                <FormsTable
                  name={
                    shown?.name ?? (search || !view.role ? messages.manage.myForms : text.kinds[view.role])
                  }
                  forms={found}
                  onShelve={(form) => ask({ what: 'place', forms: [form], isToAdd: false })}
                  picked={picked}
                  onPick={({ slug }) => picking.toggle(slug)}
                />
              ) : shown ? (
                <EmptyCollection onFill={fill} />
              ) : (
                <NoneFound search={search} />
              )}
            </div>
            {isPicking && (
              <Picked
                total={picked.length}
                isAll={isAll}
                onAll={() =>
                  picking.set(isAll ? [] : [...new Set([...picked, ...found.map(({ slug }) => slug)])])
                }
                onCancel={picking.stop}
                onPut={() =>
                  ask({
                    what: 'place',
                    forms: forms.filter(({ slug }) => picked.includes(slug)),
                    isToAdd: true,
                  })
                }
                onTakeOut={shown && (() => void takeOut(shown, picked))}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="block">
          <NoForms />
        </div>
      )}
      {dialog}
    </main>
  )
}

/** Another person wants to hand over a form to it. */
function Offered({ handover }: { handover: Handover }) {
  const { slug, title: written, by, group, until } = handover
  const title = written.trim() || text.untitled
  const { wants, see, about } = messages.handover.offered
  return (
    <div className="notice notice--changed">
      <p>
        <strong>{by}</strong>
        {wants(title, group)} {messages.handover.until(dayBefore(new Date(until)), group !== undefined)}
      </p>
      <Link className="link-button" to={`/handover/${slug}`}>
        {see}
        <span className="visually-hidden">{about(title)}</span>
      </Link>
    </div>
  )
}

const CreateForm = ({ collection }: { collection?: string | undefined }) => (
  <Link
    className="button button--primary"
    to={`/manage/new${writeFormsView({ ...(collection && { collection }) })}`}
  >
    <Icon name="plus" />
    {text.create}
  </Link>
)

function NoneFound({ search }: { search: string | undefined }) {
  const { title, detail, see } = text.none
  return (
    <EmptyMessage icon="search" title={title} detail={search ? detail(search) : ''}>
      <Link className="button" to="/manage">
        {see}
      </Link>
    </EmptyMessage>
  )
}

function NoForms() {
  const { mayCreateForms } = usePerson()
  const { title, creator, viewer } = text.empty
  return (
    <EmptyMessage icon="list" title={title} detail={mayCreateForms ? creator : viewer}>
      {mayCreateForms && <CreateForm />}
    </EmptyMessage>
  )
}
