import { ownLanguageName } from '@kaduforms/core'
import type { MouseEvent } from 'react'
import { useReadingIn } from '../words/reading-in.tsx'

/** To read the form in another of its languages. All of them are in sight, each one with its own name. */
export function Languages() {
  const { words, language, languages, untranslated, choose } = useReadingIn()
  if (languages.length < 2) return null
  const change = (event: MouseEvent, next: string) => {
    // In another tab, it is the address that says it.
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    choose(next)
  }
  return (
    <nav className="languages" aria-label={words.languages.title}>
      <ul>
        {languages.map((each) => (
          <li key={each}>
            <a
              href={`?lang=${each}`}
              lang={each}
              hrefLang={each}
              aria-current={each === language || undefined}
              onClick={(event) => change(event, each)}
            >
              {ownLanguageName(each)}
            </a>
          </li>
        ))}
      </ul>
      {untranslated.size > 0 && <p className="languages__note">{words.languages.partly}</p>}
    </nav>
  )
}
