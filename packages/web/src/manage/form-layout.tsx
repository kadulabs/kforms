import type { ManagedForm } from '@kforms/api'
import { NavLink, Outlet, useRouteLoaderData } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'

const text = messages.managedForm

/** The form that is being managed. */
export const useManagedForm = () => useRouteLoaderData('managed-form') as ManagedForm

/** What is around all the pages of a form. */
export function FormLayout() {
  const { slug, title } = useManagedForm()
  return (
    <>
      <section className="form-bar" aria-labelledby="form-title">
        <div className="form-bar__form">
          <h1 id="form-title">{title}</h1>
        </div>
        <nav className="tabs" aria-label={text.navigation}>
          <NavLink to={`/manage/${slug}`}>{text.submissions}</NavLink>
        </nav>
        <a className="form-bar__open" href={`/${slug}`} target="_blank" rel="noreferrer">
          <span>
            {text.open} <span className="visually-hidden">{text.newTab}</span>
          </span>
          <Icon name="open" />
        </a>
      </section>
      <Outlet />
    </>
  )
}
