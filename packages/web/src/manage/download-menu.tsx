import { formatSize } from '@kaduforms/core'
import { Link } from 'react-router'
import { downloadAddress } from '../api.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { Menu } from './menu.tsx'
import type { View } from './view.ts'

const text = messages.submissions
const formats = ['xlsx', 'csv', 'json'] as const

interface Props {
  slug: string
  view: View
  found: number
  /** What the files of all of them take up, if there are any. */
  filesSize: number | undefined
  /** The unit can fill in something in the spreadsheet, and bring it back. */
  canBringBack: boolean
}

/** What is being seen, in a file: all the pages, and in the same order. */
export function DownloadMenu({ slug, view, found, filesSize, canBringBack }: Props) {
  if (found === 0) return null
  const summary = (
    <>
      {text.download}
      <Icon name="menu" />
    </>
  )
  return (
    <Menu look="button" summary={summary}>
      {(close) => (
        <>
          <p className="menu__note">{view.search ? text.downloadFound(found) : text.downloadAll(found)}</p>
          <ul>
            {formats.map((format) => (
              <li key={format}>
                <a className="menu__item" href={downloadAddress(slug, format, view)} download onClick={close}>
                  {text.formats[format]}
                  <span>.{format}</span>
                </a>
              </li>
            ))}
          </ul>
          {filesSize !== undefined && (
            <ul>
              <li>
                <a className="menu__item" href={downloadAddress(slug, 'zip', view)} download onClick={close}>
                  {text.attached}
                  <span>.zip, {formatSize(filesSize)}</span>
                </a>
              </li>
            </ul>
          )}
          {canBringBack && (
            <ul>
              <li>
                <Link className="menu__item" to={`/manage/${slug}/fill-in`}>
                  {messages.teamSheet.title}
                </Link>
              </li>
            </ul>
          )}
        </>
      )}
    </Menu>
  )
}
