import { useState } from 'react'
import { useManagedForm } from '../manage/form-layout.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { CodeField } from './copy.tsx'
import { addressOf } from './share-address.tsx'

const text = messages.share.embed

const escaped = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

/** What goes in the page of the other web. `path` is what goes after `/embed`. */
export const codeFor = (path: string, title: string, height: number) =>
  `<iframe src="${addressOf(`embed/${path}`)}" title="${escaped(title)}" width="100%" height="${height}" style="border: 1px solid #cfd3db" allow="fullscreen" loading="lazy"></iframe>`

/** The form, inside the page of another web. */
export function Embed({ title }: { title: string }) {
  const { slug, needsAccount } = useManagedForm()
  const [isSeen, setIsSeen] = useState(false)
  // With the account, there is only a button.
  const code = codeFor(slug, title, needsAccount ? 360 : 900)
  return (
    <section className="block block--short" aria-labelledby="embed">
      <h3 className="block__title" id="embed">
        {text.title}
      </h3>
      <div className="sharing__part">
        {needsAccount && (
          <div className="notice notice--changed">
            <p>{text.needsAccount}</p>
          </div>
        )}
        <p className="sharing__text">{text.detail}</p>
        <CodeField label={text.code} value={code} />
        <details
          className="fold"
          open={isSeen}
          onToggle={({ currentTarget }) => setIsSeen(currentTarget.open)}
        >
          <summary>
            <span className="question__label">{text.sample}</span>
            <Icon name="menu" />
          </summary>
          <div className="fold__body">
            {isSeen && (
              // oxlint-disable-next-line react/iframe-missing-sandbox -- It is a page of this same server.
              <iframe
                className={`sharing__frame ${needsAccount ? 'sharing__frame--short' : ''}`}
                src={`/embed/${slug}`}
                title={text.sampleOf(title)}
                // It is the real one: what was sent from here would be one more submission.
                inert
              />
            )}
            <p className="prop__help">
              {text.height} <code>height</code>.
            </p>
          </div>
        </details>
      </div>
    </section>
  )
}
