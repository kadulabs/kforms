import { Link } from 'react-router'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useManagedForm } from './form-layout.tsx'
import { Menu } from './menu.tsx'

const text = messages.deliveries.menu

/** In a form that nobody answers, the two ways to write something for somebody. */
export function AddMenu() {
  const { slug } = useManagedForm()
  const summary = (
    <>
      {text.add}
      <Icon name="menu" />
    </>
  )
  return (
    <Menu look="button" summary={summary}>
      {() => (
        <ul>
          <li>
            <Link className="menu__item" to={`/manage/${slug}/deliver/new`}>
              {text.one}
            </Link>
          </li>
          <li>
            <Link className="menu__item" to={`/manage/${slug}/deliver`}>
              {text.sheet}
            </Link>
          </li>
        </ul>
      )}
    </Menu>
  )
}
