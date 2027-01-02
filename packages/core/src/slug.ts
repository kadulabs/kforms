import { unnamed } from './messages.ts'

/** The first part of the addresses of the application, and the pages that there are inside `manage` besides the ones of each form. */
const reserved = new Set([
  'api',
  'assets',
  'auth',
  'brand',
  'embed',
  'handover',
  'healthz',
  'join',
  'mail',
  'manage',
  'new',
  'reply',
  'reports',
  'section',
  'sections',
  'sent',
  'template',
  'to-review',
  'trash',
])

/** The address of a form: what goes after the name of the server. */
export const isSlug = (value: string) =>
  /^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$/.test(value) && !reserved.has(value)

/** Shorter than what an address can have, to add a number to it if there is another one. */
const longest = 60

/** The address that is proposed for a title. It can be reserved, or already have a form. */
export function slugFrom(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const short = slug.length > longest ? slug.slice(0, longest + 1).replace(/-[^-]*$/, '') : slug
  return short.slice(0, longest) || unnamed
}
