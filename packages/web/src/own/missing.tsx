import type { MissingForm } from '@kaduforms/api'
import { translated, translationOf } from '@kaduforms/core'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { shortDeadline } from '../when.ts'
import { languageOf } from '../words/choice.ts'
import { useReadingIn } from '../words/reading-in.tsx'

/** The ones of a form that are seen at once. */
const mostSeen = 8

/** What somebody is in charge of and has not arrived: each one leads to its form, with it already chosen. */
export function Missing({ forms }: { forms: MissingForm[] }) {
  const { missing: text } = useReadingIn().words.own
  return (
    <section className="block block--short" aria-labelledby="missing">
      <h2 className="block__title" id="missing">
        {text.title}
      </h2>
      <p className="owed__why">{text.detail}</p>
      {forms.map((form) => (
        <OfForm key={form.slug} {...form} />
      ))}
    </section>
  )
}

function OfForm(form: MissingForm) {
  const { slug, closesAt, options } = form
  const { words, ofPage } = useReadingIn()
  const [isOpen, setIsOpen] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  // In the one in which it is going to be opened, that can be another one than the one of the page.
  const language = languageOf(form)
  const lang = language === ofPage ? undefined : language
  const seen = isOpen || options.length <= mostSeen + 1 ? options : options.slice(0, mostSeen)
  const open = () => {
    flushSync(() => setIsOpen(true))
    // What was pressed is no longer there.
    list.current?.querySelectorAll('a')[mostSeen]?.focus()
  }
  return (
    <>
      <div className="owed__form">
        <h3 id={`missing-${slug}`} lang={lang}>
          {translated<MissingForm>(form, language).title}
        </h3>
        {closesAt && <span>{shortDeadline(new Date(closesAt), words)}</span>}
      </div>
      <ul className="form-list" ref={list} aria-labelledby={`missing-${slug}`}>
        {seen.map(({ key, label, given }) => (
          <li key={key} className="form-list__item" lang={lang}>
            {/* What goes after `#` is only read when the page is loaded. */}
            <a className="form-list__link" href={`/${slug}#${given}`}>
              {translationOf(form, language, key)?.text ?? label}
            </a>
          </li>
        ))}
      </ul>
      {seen.length < options.length && (
        <p className="owed__rest">
          <button type="button" className="link-button" onClick={open}>
            {words.own.missing.seeAll(options.length)}
          </button>
        </p>
      )}
    </>
  )
}
