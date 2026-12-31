import type { Cover } from '@kforms/core'
import type { ReactNode, Ref } from 'react'
import { Link, useParams } from 'react-router'
import { useAppliedLook } from '../look/apply.ts'
import { Footer, Icon, Identity, useInstitution } from '../pages/parts.tsx'
import { ReadingAids } from '../reading/aids.tsx'
import { useAppliedChoice } from '../reading/choice.ts'
import { ReadingLine } from '../reading/line.tsx'
import { useWords } from '../words/reading-in.tsx'
import { type AboutForm, BannerImage, CoverIntro, FormIntro, type Moment } from './form-intro.tsx'
import { useIsInside } from './inside.tsx'
import { Languages } from './languages.tsx'
import { imageAddress } from './picture.tsx'

interface Common {
  form: AboutForm
  closesAt?: string | undefined
  /** Then there is no way out of the form: it is inside another page. */
  isTrial?: boolean
  children: ReactNode
}

interface Props extends Common {
  /** What is seen of it now, for the title of the window. */
  part?: string | undefined
  moment?: Moment
  /** The steps, and whether it is saved. */
  progress?: ReactNode
}

const layouts: Partial<Record<Cover, string>> = {
  top: 'layout layout--top',
  title: 'layout layout--top layout--title',
}

/** What is around all the pages of a form for who answers it. */
export function FormFrame({
  form,
  closesAt,
  isTrial = false,
  part,
  moment = 'start',
  progress,
  children,
}: Props) {
  const { cover = 'column', banner, background } = form.look ?? {}
  // Beside the questions there is room for it in all the pages. In a phone, only in the first one.
  const hasBanner = banner && (cover === 'column' || (cover !== 'title' && moment === 'start'))
  return (
    <Window form={form} part={part} className={layouts[cover] ?? 'layout'}>
      {background && (
        <img
          className="backdrop"
          src={imageAddress(background)}
          width={background.width}
          height={background.height}
          alt=""
          // In a phone it is not seen, and then it is not asked for.
          loading="lazy"
        />
      )}
      <header className="layout__side layout__side--form">
        <Top language={form.language} isTrial={isTrial} />
        {hasBanner && <BannerImage banner={banner} />}
        <FormIntro form={form} closesAt={closesAt} moment={moment} />
        {progress && <div className="progress">{progress}</div>}
      </header>
      <div className="layout__main">
        <main className="page page--form">{children}</main>
        <End />
      </div>
    </Window>
  )
}

/** A page before the questions, only with what it is about. `children` is what begins it. */
export function FormCover({
  form,
  closesAt,
  isTrial = false,
  heading,
  children,
}: Common & { heading?: Ref<HTMLHeadingElement> }) {
  const banner = form.look?.banner
  return (
    <Window form={form} className="cover">
      <header className="cover__top">
        <Top language={form.language} isTrial={isTrial} />
        {banner && <BannerImage banner={banner} className="cover__image" />}
      </header>
      <main className="cover__page">
        <CoverIntro form={form} closesAt={closesAt} heading={heading} />
        {children}
      </main>
      <End />
    </Window>
  )
}

interface WindowProps {
  form: Pick<AboutForm, 'title' | 'look'>
  part?: string | undefined
  className: string
  children: ReactNode
}

function Window({ form: { title, look }, part, className, children }: WindowProps) {
  const institution = useInstitution()
  const { hasLine } = useAppliedChoice()
  useAppliedLook(look)
  return (
    <div className={className}>
      <title>{[...(part ? [part] : []), title, institution].join(' · ')}</title>
      {children}
      {hasLine && <ReadingLine />}
    </div>
  )
}

/** The university, and what helps to read. No look of a form takes them away. */
function Top({ language, isTrial }: { language: string; isTrial: boolean }) {
  const isInside = useIsInside()
  return (
    <div className="form-top">
      {isTrial || isInside ? (
        <p className="identity identity--small">
          <Identity />
        </p>
      ) : (
        <Link className="identity identity--small" to="/">
          <Identity />
        </Link>
      )}
      <ReadingAids language={language} />
      {isInside && <OpenApart />}
      <Languages />
    </div>
  )
}

/** Out of the page where it is. What has been written stays in this one: most browsers do not share it. */
function OpenApart() {
  const { embedded: text } = useWords()
  const { slug } = useParams()
  return (
    <a className="form-top__open" href={`/${slug}`} target="_blank" rel="noopener noreferrer">
      <span>{text.open}</span>
      <Icon name="open" />
    </a>
  )
}

/** Inside another web, whose it is matters more than what it is made with. */
function End() {
  const institution = useInstitution()
  const {
    embedded: {
      whose: [before, after],
    },
  } = useWords()
  if (!useIsInside()) return <Footer />
  return (
    <footer className="site-footer">
      <p>
        {before} <strong>{institution}</strong>
        {after}
      </p>
    </footer>
  )
}
