import { findPart } from '@kforms/core'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { pageOf } from './history.ts'
import { ItemBar } from './item-bar.tsx'
import { nameOf, nameOfPage, untitled } from './names.ts'
import { ids } from './use-editing.ts'

const text = messages.edit

/** On the left: the data of the form, its pages, and inside them their blocks. */
export function Outline() {
  const { state, select, addPage } = useEditor()
  const { form, selected } = state
  const seen = pageOf(state).id
  const barOf = (id: string) => id === selected && <ItemBar found={findPart(form, id)!} isInOutline />
  return (
    <nav className="editor__pages" aria-label={text.parts}>
      <ul className="outline">
        <li className="outline__form">
          <button
            type="button"
            className="outline__item"
            aria-current={selected === undefined ? 'true' : undefined}
            onClick={() => select(undefined)}
          >
            <Icon name="form" />
            <span className="outline__name">{text.formData}</span>
          </button>
        </li>
        {form.pages.map((page, index) => (
          <li key={page.id} className="outline__page">
            <button
              type="button"
              className="outline__item"
              id={ids.outline(page.id)}
              aria-current={page.id === selected ? 'true' : page.id === seen ? 'page' : undefined}
              onClick={() => select(page.id)}
            >
              <span className="outline__number">{index + 1}</span>
              <span className={`outline__name ${untitled(page.title)}`}>{nameOfPage(page)}</span>
            </button>
            {barOf(page.id)}
            <ul>
              {page.blocks.map((block) => (
                <li key={block.id}>
                  <button
                    type="button"
                    className="outline__item outline__item--block"
                    id={ids.outline(block.id)}
                    aria-current={block.id === selected ? 'true' : undefined}
                    onClick={() => select(block.id)}
                  >
                    <span className={`outline__name ${untitled(block.title)}`}>
                      {nameOf({ kind: 'block', part: block })}
                    </span>
                    <span className="outline__count">
                      {block.questions.length}
                      <span className="visually-hidden"> {text.questions(block.questions.length)}</span>
                    </span>
                  </button>
                  {barOf(block.id)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <button type="button" className="outline__add" onClick={addPage}>
        <Icon name="plus" />
        {text.addPage}
      </button>
    </nav>
  )
}
