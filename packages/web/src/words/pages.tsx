import { type Translatable, wordLanguages } from '@kaduforms/core'
import { type ReactNode, useMemo } from 'react'
import { useInstallation } from '../pages/parts.tsx'
import { prepareLanguage } from './choice.ts'
import { InLanguage } from './reading-in.tsx'

/** What is not of a form, as if it was one in these languages. The first one is for who reads none of them. */
const pagesIn = ([language = 'es', ...others]: string[]): Translatable => ({
  language,
  title: '',
  translations: Object.fromEntries(others.map((each) => [each, { offered: true, texts: {} }])),
})

/** All that is needed to read the pages that are not of a form, before they are seen. */
export const preparePages = (languages: string[] = wordLanguages): Promise<void> =>
  prepareLanguage(pagesIn(languages))

const onlySpanish = ['es']

interface Props {
  /** For who manages forms, who has all in it. */
  isSpanish?: boolean
  children: ReactNode
}

/** What is not of a form, in the language that who reads it has chosen, or in the one of its browser. */
export function InPages({ isSpanish = false, children }: Props) {
  // Where the page says that it could not be loaded, nothing is known of the university.
  const languages = useInstallation()?.languages ?? wordLanguages
  const pages = useMemo(() => pagesIn(isSpanish ? onlySpanish : languages), [isSpanish, languages])
  return <InLanguage form={pages}>{children}</InLanguage>
}
