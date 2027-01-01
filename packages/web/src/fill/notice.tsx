import type { Block } from '@kaduforms/core'
import { Icon } from '../pages/parts.tsx'
import { useWords } from '../words/reading-in.tsx'

/** The classes of a block: one that says something that matters looks different. */
export const blockClass = ({ notice }: Block): string =>
  notice ? `block block--notice block--${notice}` : 'block'

/** Over its title: what it is, also for who does not see its colour. */
export function NoticeMark({ block: { id, notice } }: { block: Block }) {
  const { notices } = useWords().fill
  return (
    notice && (
      <p className="block__notice" id={`notice-${id}`}>
        <Icon name={notice === 'stop' ? 'form-closed' : 'alert'} />
        {notices[notice]}
      </p>
    )
  )
}
