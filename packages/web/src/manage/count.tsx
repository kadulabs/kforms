import { Link } from 'react-router'

interface Props {
  total: number
  /** Of all of them. */
  part?: number
  name: string
  isCurrent: boolean
  /** Nothing if which ones they are is not said. */
  to: string | undefined
}

/** How many there are of something, and the way to see only them. */
export function Count({ total, part, name, isCurrent, to }: Props) {
  const inside = (
    <>
      <b>
        {total.toLocaleString('es-ES')}
        {part !== undefined && total > 0 && (
          <>
            {' '}
            <small>{part.toLocaleString('es-ES', { style: 'percent' })}</small>
          </>
        )}
      </b>
      <span>{name}</span>
    </>
  )
  if (to === undefined) return <div>{inside}</div>
  return (
    <Link to={to} aria-current={isCurrent || undefined}>
      {inside}
    </Link>
  )
}
