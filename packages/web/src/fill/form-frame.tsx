import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Footer, Identity, useInstitution } from '../pages/parts.tsx'
import { ReadingAids } from '../reading/aids.tsx'
import { useAppliedChoice } from '../reading/choice.ts'
import { ReadingLine } from '../reading/line.tsx'

interface Props {
  /** The one of the form, and what it says. */
  form: { language: string; title: string }
  /** What is seen of it now, for the title of the window. */
  part?: string | undefined
  /** Then there is no way out of the form: it is inside another page. */
  isTrial?: boolean
  /** On the side, under the name of the university. */
  side: ReactNode
  children: ReactNode
}

/** What is around all the pages of a form for who answers it. */
export function FormFrame({ form: { language, title }, part, isTrial = false, side, children }: Props) {
  const institution = useInstitution()
  const { hasLine } = useAppliedChoice()
  return (
    <div className="layout" lang={language}>
      <title>{[...(part ? [part] : []), title, institution].join(' · ')}</title>
      <header className="layout__side layout__side--form">
        <div className="form-top">
          {isTrial ? (
            <p className="identity identity--small">
              <Identity />
            </p>
          ) : (
            <Link className="identity identity--small" to="/">
              <Identity />
            </Link>
          )}
          <ReadingAids language={language} />
        </div>
        {side}
      </header>
      <div className="layout__main">
        <main className="page page--form">{children}</main>
        <Footer />
      </div>
      {hasLine && <ReadingLine />}
    </div>
  )
}
