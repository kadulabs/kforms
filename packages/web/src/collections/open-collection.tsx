import type { Collection } from '@kaduforms/api'
import type { MouseEvent } from 'react'
import { Menu } from '../manage/menu.tsx'
import { messages } from '../messages.ts'
import { EmptyMessage, Icon } from '../pages/parts.tsx'

const text = messages.collections

/** Where the focus goes when it is opened because it has just been created. */
export const openCollectionId = 'open-collection'

interface Props {
  collection: Collection
  /** Nothing if there is nothing to add, or if it is already offered because it is empty. */
  onFill: (() => void) | undefined
  onRename: () => void
  /** Nothing if there is none that can be copied. */
  onCopy: (() => void) | undefined
  onRemove: () => void
  /** While some are being chosen, only its name is seen. */
  isPicking: boolean
}

/** The name of the collection that is open, and what can be done with it. */
export const OpenCollection = ({ collection, onFill, onRename, onCopy, onRemove, isPicking }: Props) => (
  <div className="collection">
    <h2 className="collection__name" id={openCollectionId} tabIndex={-1}>
      {collection.name} <span className="toolbar__count">{collection.forms.length}</span>
    </h2>
    {!isPicking && onFill && (
      <button type="button" className="link-button" aria-haspopup="dialog" onClick={onFill}>
        <Icon name="plus" />
        {text.add}
      </button>
    )}
    {!isPicking && (
      <Menu
        look="link-button"
        summary={
          <>
            {text.options}
            <Icon name="menu" />
          </>
        }
      >
        {(close) => {
          const choose = (action: () => void) => (event: MouseEvent<HTMLElement>) => {
            // What is chosen is hidden now, and the focus has to have where to come back to.
            event.currentTarget.closest('details')!.querySelector('summary')!.focus()
            close()
            action()
          }
          return (
            <ul>
              <li>
                <button type="button" className="menu__item collection__do" onClick={choose(onRename)}>
                  {text.rename.title}
                </button>
              </li>
              {onCopy && (
                <li>
                  <button type="button" className="menu__item collection__do" onClick={choose(onCopy)}>
                    {text.copy.title}
                  </button>
                </li>
              )}
              <li>
                <button type="button" className="menu__item collection__do" onClick={choose(onRemove)}>
                  {text.remove} <span>{text.removeHelp}</span>
                </button>
              </li>
            </ul>
          )
        }}
      </Menu>
    )}
  </div>
)

export const EmptyCollection = ({ onFill }: Pick<Props, 'onFill'>) => (
  <EmptyMessage icon="collection" title={text.empty.title} detail={text.empty.detail}>
    {onFill && (
      <button type="button" className="button button--primary" aria-haspopup="dialog" onClick={onFill}>
        {text.add}
      </button>
    )}
  </EmptyMessage>
)
