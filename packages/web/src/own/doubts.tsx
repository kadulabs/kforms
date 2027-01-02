import type { AskedDoubt } from '@kaduforms/api'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import { Doubt } from '../fill/doubts.tsx'
import { useReadingIn } from '../words/reading-in.tsx'

/** The ones that are seen at once. */
const mostSeen = 3

/** What somebody has asked about the forms, and what it has been answered. */
export function AskedDoubts({ doubts }: { doubts: AskedDoubt[] }) {
  const { words, ofPage } = useReadingIn()
  const { doubts: text } = words
  const [isWhole, setIsWhole] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const seen = isWhole || doubts.length <= mostSeen + 1 ? doubts : doubts.slice(0, mostSeen)
  const open = () => {
    flushSync(() => setIsWhole(true))
    // What was pressed is no longer there.
    list.current?.querySelectorAll<HTMLElement>(':scope > li')[mostSeen]?.focus()
  }
  return (
    <section className="block block--short" aria-labelledby="own-doubts">
      <h2 className="block__title" id="own-doubts">
        {text.mine}
      </h2>
      <ul className="asked-list" ref={list}>
        {seen.map(({ title, language, about, slug, ...doubt }) => (
          <li key={doubt.id} tabIndex={-1}>
            <div className="asked-list__head" lang={language === ofPage ? undefined : language}>
              <h3>{title}</h3>
              {about && <span>{about}</span>}
            </div>
            <Doubt doubt={doubt} />
            {slug && (
              <p>
                <Link to={`/${slug}`} aria-label={`${text.openForm}: ${title}`}>
                  {text.openForm}
                </Link>
              </p>
            )}
          </li>
        ))}
      </ul>
      {seen.length < doubts.length && (
        <p className="owed__rest">
          <button type="button" className="link-button" onClick={open}>
            {text.seeAll(doubts.length)}
          </button>
        </p>
      )}
    </section>
  )
}
