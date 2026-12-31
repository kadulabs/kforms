import type { Collection, ManagedForm } from '@kaduforms/api'
import { Link, useNavigate } from 'react-router'
import { type FormsView, kindsOf, writeFormsView } from '../manage/my-forms-view.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.collections
const { kinds: names } = messages.myForms

interface Props {
  forms: ManagedForm[]
  collections: Collection[]
  view: FormsView
  onCreate: () => void
}

interface Entry {
  name: string
  total: number
  /** What it shows, in the address. */
  view: string
}

const kindEntries = (forms: ManagedForm[]): Entry[] =>
  kindsOf(forms).map(({ role, total }) => ({
    name: role ? names[role] : names.all,
    total,
    view: writeFormsView({ ...(role && { role }) }),
  }))
const collectionEntries = (collections: Collection[]): Entry[] =>
  collections.map(({ id, name, forms }) => ({
    name,
    total: forms.length,
    view: writeFormsView({ collection: id }),
  }))
/** What is looked for is looked for in all of them. */
const currentOf = ({ search, ...view }: FormsView) => (search ? '' : writeFormsView(view))

/** What can be seen in the list, at its side: what somebody can do with the forms, and its own collections. */
export function Shelf({ forms, collections, view, onCreate }: Props) {
  const current = currentOf(view)
  return (
    <nav className="shelf" aria-label={names.label}>
      <ul className="outline">
        {kindEntries(forms).map((entry) => (
          <Item key={entry.view} entry={entry} current={current} />
        ))}
      </ul>
      <div className="shelf__own">
        <h2 className="shelf__title" id="own">
          {text.title}
        </h2>
        {collections.length > 0 ? (
          <ul className="outline" aria-labelledby="own">
            {collectionEntries(collections).map((entry) => (
              <Item key={entry.view} entry={entry} current={current} />
            ))}
          </ul>
        ) : (
          <p className="shelf__none">{text.none}</p>
        )}
        <button type="button" className="outline__add" aria-haspopup="dialog" onClick={onCreate}>
          <Icon name="plus" />
          {text.new.title}
        </button>
      </div>
    </nav>
  )
}

const Item = ({ entry: { name, total, view }, current }: { entry: Entry; current: string }) => (
  <li>
    <Link
      className="outline__item"
      to={`/manage${view}`}
      aria-current={view === current ? 'true' : undefined}
    >
      <span className="outline__name">{name}</span>
      <span className="outline__count">
        {total.toLocaleString('es-ES')}
        <span className="visually-hidden">{names.forms(total)}</span>
      </span>
    </Link>
  </li>
)

const optionsOf = (entries: Entry[]) =>
  entries.map(({ name, total, view }) => (
    <option key={view} value={view}>
      {`${name} (${total.toLocaleString('es-ES')})`}
    </option>
  ))

/** The same, in a field over the list, if there is no room at its side. */
export function ShelfField({ forms, collections, view, onCreate }: Props) {
  const navigate = useNavigate()
  const [short, rest] = text.create
  return (
    <div className="shelf__pick">
      <select
        className="input"
        aria-label={names.label}
        value={currentOf(view)}
        onChange={({ target }) => void navigate(`/manage${target.value}`)}
      >
        {optionsOf(kindEntries(forms))}
        {collections.length > 0 && (
          <optgroup label={text.title}>{optionsOf(collectionEntries(collections))}</optgroup>
        )}
      </select>
      <button type="button" className="button" aria-haspopup="dialog" onClick={onCreate}>
        <Icon name="plus" />
        <span>
          {short}
          <span className="shelf__word">{rest}</span>
        </span>
      </button>
    </div>
  )
}
