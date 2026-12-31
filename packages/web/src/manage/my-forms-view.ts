import type { ManagedForm, Role } from '@kforms/api'
import { simplified } from '../simplified.ts'

/** What is being seen of the forms. It is in the address, so that going back works. */
export interface FormsView {
  /** Only the ones with which somebody can do that. */
  role?: Role
  search?: string
}

const roles: Role[] = ['owner', 'editor', 'viewer']

/** Anybody can write an address: what is not understood is as if it was not there. */
export function readFormsView(params: URLSearchParams): FormsView {
  const role = roles.find((one) => one === params.get('role'))
  const search = params.get('search')?.trim()
  return { ...(role && { role }), ...(search && { search }) }
}

/** With its `?`, or nothing if it is what is seen at the beginning. */
export function writeFormsView({ role, search }: FormsView): string {
  const params = new URLSearchParams({ ...(role && { role }), ...(search && { search }) })
  return params.size > 0 ? `?${params}` : ''
}

/** How many there are of each kind, if there are some of several. */
export function kindsOf(forms: ManagedForm[]): { role: Role | undefined; total: number }[] {
  const kinds = roles
    .map((role) => ({ role, total: forms.filter((form) => form.role === role).length }))
    .filter(({ total }) => total > 0)
  return kinds.length > 1 ? [{ role: undefined, total: forms.length }, ...kinds] : []
}

/** Its title, its address or the name of whose it is has what is looked for. */
export function findForms(forms: ManagedForm[], { role, search = '' }: FormsView): ManagedForm[] {
  const wanted = simplified(search).replace(/^\//, '')
  return forms.filter(
    (form) =>
      (!role || form.role === role) &&
      [form.title, form.slug, ...(form.role === 'owner' && !form.isOfGroup ? [] : [form.owner])].some((one) =>
        simplified(one).includes(wanted),
      ),
  )
}
