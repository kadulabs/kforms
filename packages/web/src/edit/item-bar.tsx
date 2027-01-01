import type { Found } from '@kaduforms/core'
import { messages } from '../messages.ts'
import { useEditor } from './context.ts'
import { IconButton } from '../pages/icon-button.tsx'
import { ids } from './ids.ts'
import { nameOf } from './names.ts'

const text = messages.edit.bar

interface Props {
  found: Found
  isInOutline?: boolean
}

/** What can be done with what is selected. */
export function ItemBar({ found, isInOutline = false }: Props) {
  const editor = useEditor()
  const { kind, part, index, total } = found
  return (
    <div
      className={`item-bar${isInOutline ? ' item-bar--outline' : ''}`}
      role="group"
      aria-label={text.what(nameOf(found))}
    >
      <button type="button" className="jump" onClick={() => document.getElementById(ids.properties)?.focus()}>
        {text.properties}
      </button>
      {kind !== 'team' && (
        <>
          <IconButton
            icon="up"
            label={text.up}
            isDisabled={index === 0}
            onPress={() => editor.move(part.id, -1)}
          />
          <IconButton
            icon="down"
            label={text.down}
            isDisabled={index === total - 1}
            onPress={() => editor.move(part.id, 1)}
          />
          <IconButton icon="copy" label={text.duplicate} onPress={() => editor.duplicate(part.id)} />
        </>
      )}
      {/* There is always a page. */}
      <IconButton
        icon="remove"
        label={text.remove}
        isDisabled={kind === 'page' && total === 1}
        onPress={() => editor.remove(part.id)}
      />
    </div>
  )
}
