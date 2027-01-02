import type { Collection, ManagedForm, Role } from '@kaduforms/api'
import { simplified } from '@kaduforms/core'
import { messages } from '../messages.ts'

/** In the list, to see some of its submissions, or what they say together, is as to see all of them. */
type Kind = Exclude<Role, 'summary' | 'partial'>
const kindOf = ({ role }: ManagedForm): Kind => (role === 'summary' || role === 'partial' ? 'viewer' : role)

/** What is being seen of the forms. It is in the address, so that going back works. */
export interface FormsView {
  /** Only the ones with which somebody can do that. */
  role?: Kind
  /** Only the ones of a collection. */
  collection?: string
  /** It looks in all of them. What was being seen comes back when it is taken away. */
  search?: string
}

const roles: Kind[] = ['owner', 'editor', 'viewer']
const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/

/** Anybody can write an address: what is not understood is as if it was not there. */
export function readFormsView(params: URLSearchParams): FormsView {
  const search = params.get('search')?.trim()
  const found = search && { search }
  const collection = params.get('collection')
  if (collection && uuid.test(collection)) return { collection, ...found }
  const role = roles.find((one) => one === params.get('role'))
  return { ...(role && { role }), ...found }
}

/** With its `?`, or nothing if it is what is seen at the beginning. */
export function writeFormsView({ role, collection, search }: FormsView): string {
  const params = new URLSearchParams({
    ...(role && { role }),
    ...(collection && { collection }),
    ...(search && { search }),
  })
  return params.size > 0 ? `?${params}` : ''
}

/** How many there are in all, and of each kind if there are some of several. */
export function kindsOf(forms: ManagedForm[]): { role: Kind | undefined; total: number }[] {
  const kinds = roles
    .map((role) => ({ role, total: forms.filter((form) => kindOf(form) === role).length }))
    .filter(({ total }) => total > 0)
  return [{ role: undefined, total: forms.length }, ...(kinds.length > 1 ? kinds : [])]
}

/** The ones of its kind or of the collection that is open. Or, of all of them, the ones where what is looked for is. */
export function findForms(
  forms: ManagedForm[],
  { role, search }: FormsView,
  opened?: Collection,
): ManagedForm[] {
  if (search) return forms.filter((form) => hasWritten(form, search))
  if (opened) return forms.filter(({ slug }) => opened.forms.includes(slug))
  return role ? forms.filter((form) => kindOf(form) === role) : forms
}

/** If its title, its address or the name of whose it is has what is looked for. */
function hasWritten(form: ManagedForm, search: string): boolean {
  const wanted = simplified(search).replace(/^\//, '')
  return [form.title, form.slug, ...(isOwn(form) ? [] : [form.owner])].some((one) =>
    simplified(one).includes(wanted),
  )
}

export const titleOf = (form: ManagedForm) => form.title.trim() || messages.myForms.untitled

/** It is of who looks at it, and not of its group. */
export const isOwn = ({ role, isOfGroup }: ManagedForm) => role === 'owner' && !isOfGroup
