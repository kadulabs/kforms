import type { Block, Page, Question } from '@kaduforms/core'
import { useState } from 'react'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useCompanyOfEditor } from './company-context.ts'
import { useEditor } from './context.ts'
import { ids } from './ids.ts'
import { RichProperty, withMarks } from './rich-property.tsx'
import { fieldOf } from './text-places.ts'

const text = messages.edit.properties.moreHelp

/** What only some need to know. Most of them do not have it, so it is closed: what is at its side says whether there is some. */
export function MoreHelpProperty({ part }: { part: Question | Block | Page }) {
  const { write } = useEditor()
  const { undecided } = useCompanyOfEditor()
  const [isOpen, setIsOpen] = useState(false)
  const { moreHelp, format } = part
  const hasClash = undecided.some(({ place }) => {
    const { part: where, field } = fieldOf(place)
    return where === part.id && field === ids.moreHelp
  })
  return (
    <details
      className="fold"
      open={isOpen || hasClash}
      onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}
    >
      <summary>
        <span className="question__label">{text.title}</span>
        <span className="fold__state">{moreHelp ? text.written : text.notWritten}</span>
        <Icon name="menu" />
      </summary>
      <div className="fold__body">
        <RichProperty
          id={ids.moreHelp}
          kind="long"
          label={text.title}
          hasHiddenLabel
          help={text.help}
          rows={4}
          value={moreHelp}
          marks={format?.moreHelp}
          onChange={({ text: next, marks }) =>
            write(
              part.id,
              { moreHelp: next || undefined, format: withMarks(format, 'moreHelp', marks) },
              'moreHelp',
            )
          }
        />
      </div>
    </details>
  )
}
