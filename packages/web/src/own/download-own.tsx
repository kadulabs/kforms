import { formatSize } from '@kaduforms/core'
import { ownDownload } from '../api.ts'
import { Menu } from '../manage/menu.tsx'
import { Icon } from '../pages/parts.tsx'
import { useReadingIn } from '../words/reading-in.tsx'

/** All that somebody has sent, to keep it or to work with it. The files only if there are any. */
export function DownloadOwn({ filesSize }: { filesSize: number | undefined }) {
  const { words, language, ofPage } = useReadingIn()
  const { download: text } = words.own
  const summary = (
    <>
      {text.action}
      <Icon name="menu" />
    </>
  )
  return (
    <Menu look="button" summary={summary}>
      {(close) => (
        <>
          <p className="menu__note">{text.note}</p>
          <ul>
            {(['xlsx', 'json', 'zip'] as const)
              .filter((format) => format !== 'zip' || filesSize !== undefined)
              .map((format) => (
                <li key={format}>
                  <a className="menu__item" href={ownDownload(format, language)} download onClick={close}>
                    {text.formats[format]}
                    <span>
                      .{format}
                      {format === 'zip' && `, ${formatSize(filesSize!, ofPage)}`}
                    </span>
                  </a>
                </li>
              ))}
          </ul>
        </>
      )}
    </Menu>
  )
}
