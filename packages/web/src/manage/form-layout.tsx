import { canEdit, type ManagedForm, seesSubmissions } from '@kaduforms/api'
import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { Link, Outlet, useLocation, useRouteLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { FormState } from './form-state.tsx'
import { StoppedStrip } from './stopped.tsx'

const text = messages.managedForm

/** The form that is being managed. */
export const useManagedForm = () => useRouteLoaderData('managed-form') as ManagedForm

/** The pages of a form, by the end of their address. The one of its submissions has none. */
type FormPage = 'edit' | 'preview' | 'share' | 'submissions' | 'doubts' | 'members' | 'settings' | Hidden
/** The ones that are not in the tabs: the way to them is in another one. */
type Hidden = 'publish' | 'versions'
const pageAt = (address: string) =>
  (/^\/manage\/[^/]+\/(edit|preview|share|doubts|members|settings|publish|versions)/.exec(address)?.[1] ??
    'submissions') as FormPage

/** What is around the pages of a form. The editor has its own bar. */
export function FormLayout() {
  const { slug, title, state } = useManagedForm()
  const page = pageAt(useLocation().pathname)
  return (
    <>
      <FormBar title={title}>
        {page === 'preview' && (
          <div className="form-bar__end">
            <PublishLink />
          </div>
        )}
        {(state === 'open' || state === 'delivered') &&
          !['preview', 'publish', 'versions'].includes(page) && (
            <a className="form-bar__open" href={`/${slug}`} target="_blank" rel="noreferrer">
              <span>
                {text.open} <span className="visually-hidden">{text.newTab}</span>
              </span>
              <Icon name="open" />
            </a>
          )}
      </FormBar>
      <Outlet />
    </>
  )
}

interface PublishProps {
  /** What says why it cannot be published yet, by its identifier in the page. */
  notYet?: string | undefined
}

/** From where it is written and tried. */
export function PublishLink({ notYet }: PublishProps) {
  const { slug } = useManagedForm()
  const { publish } = messages.publish
  return notYet ? (
    <button type="button" className="button button--primary" aria-disabled aria-describedby={notYet}>
      {publish}
    </button>
  ) : (
    <Link className="button button--primary" to={`/manage/${slug}/publish`}>
      {publish}
    </Link>
  )
}

interface FormBarProps {
  title: string
  /** What goes at the end. */
  children: ReactNode
}

/** Which form it is, and the way to each of its pages. Who can only see its submissions does not change it. */
export function FormBar({ title, children }: FormBarProps) {
  const { slug, state, role, isDelivered, doubts } = useManagedForm()
  const mayEdit = canEdit(role)
  const page = pageAt(useLocation().pathname)
  const navigation = useRef<HTMLElement>(null)
  // In a narrow window the tabs do not all fit. With the current one in the middle, a piece of the ones at its sides is seen.
  useLayoutEffect(() => {
    const all = navigation.current
    const current = all?.querySelector<HTMLElement>(`[data-page='${page}']`)
    if (all && current)
      all.scrollLeft = current.offsetLeft - all.offsetLeft - (all.clientWidth - current.offsetWidth) / 2
  }, [page])
  const tabs = [
    ...(mayEdit
      ? [
          { name: 'edit', to: `/manage/${slug}/edit` },
          // Nobody is going to see it as who answers does.
          ...(isDelivered ? [] : [{ name: 'preview', to: `/manage/${slug}/preview` }]),
          { name: 'share', to: `/manage/${slug}/share` },
        ]
      : []),
    seesSubmissions(role)
      ? { name: 'submissions', to: `/manage/${slug}` }
      : { name: 'submissions', to: `/manage/${slug}/results`, label: text.summary },
    ...(doubts === undefined ? [] : [{ name: 'doubts', to: `/manage/${slug}/doubts`, waiting: doubts }]),
    { name: 'members', to: `/manage/${slug}/members` },
    ...(mayEdit ? [{ name: 'settings', to: `/manage/${slug}/settings` }] : []),
  ] as { name: Exclude<FormPage, Hidden>; to: string; label?: string; waiting?: number }[]
  return (
    <>
      <section className="form-bar" aria-labelledby="form-title">
        <div className="form-bar__form">
          <h1 id="form-title" className={title.trim() ? undefined : 'untitled'}>
            {title.trim() || messages.myForms.untitled}
          </h1>
          <FormState state={state} />
        </div>
        <nav ref={navigation} className="tabs" aria-label={text.navigation}>
          {tabs.map(({ name, to, label = text[name], waiting }) => (
            <Link
              key={name}
              className={name === 'edit' ? 'tabs__wide' : undefined}
              to={to}
              data-page={name}
              aria-current={name === page ? 'page' : undefined}
            >
              {label}
              {waiting ? <span className="toolbar__count"> {waiting.toLocaleString('es-ES')}</span> : null}
            </Link>
          ))}
        </nav>
        {children}
      </section>
      <StoppedStrip />
    </>
  )
}
