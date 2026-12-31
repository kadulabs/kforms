import { messages } from '../messages.ts'
import { MoveButton } from './move-button.tsx'

const text = messages.submissions

interface Props {
  /** What is in them. */
  label?: string
  page: number
  pageSize: number
  total: number
  pageAt: (page: number) => string
}

/** Which ones are being seen, and the way to the others. Nothing if they are all here. */
export function Pager({ label = text.pages, page, pageSize, total, pageAt }: Props) {
  if (total <= pageSize) return null
  const first = (page - 1) * pageSize + 1
  return (
    <nav className="pager" aria-label={label}>
      <p>{text.range(first, Math.min(first + pageSize - 1, total), total)}</p>
      <MoveButton to={page > 1 ? pageAt(page - 1) : undefined} direction="previous" />
      <MoveButton to={page * pageSize < total ? pageAt(page + 1) : undefined} direction="next" />
    </nav>
  )
}
