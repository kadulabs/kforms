import type { Cover, OfferedScore } from '@kaduforms/core'
import type { ReactNode, Ref } from 'react'
import { Link, useParams } from 'react-router'
import { useAppliedLook } from '../look/apply.ts'
import { FootLinks, Icon, Identity, useInstallation, useInstitution } from '../pages/parts.tsx'
import { ReadingAids } from '../reading/aids.tsx'
import { useAppliedChoice } from '../reading/choice.ts'
import { ReadingLine } from '../reading/line.tsx'
import { useWords } from '../words/reading-in.tsx'
import { type AboutForm, BannerImage, CoverIntro, FormIntro, Logo, type Moment } from './form-intro.tsx'
import { useIsInside } from './inside.tsx'
import { Languages } from './languages.tsx'
import { imageAddress } from './picture.tsx'

interface Common {
  form: AboutForm
  closesAt?: string | undefined
  /** Of a questionnaire. */
  score?: OfferedScore | undefined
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
  /** What is opened out of another web. If it is not said, the form. */
  apart?: string
  footer?: ReactNode
  /** Of one that who runs the installation has stopped, somebody has already told it. */
  isStopped?: boolean
}

const layouts: Partial<Record<Cover, string>> = {
  top: 'layout layout--top',
  title: 'layout layout--top layout--title',
}

/** What is around all the pages of a form for who answers it. */
export function FormFrame({
  form,
  closesAt,
  score,
  isTrial = false,
  part,
  moment = 'start',
  progress,
  apart,
  footer,
  isStopped = false,
  children,
}: Props) {
  const { cover = 'column', banner } = form.look ?? {}
  // Beside the questions there is room for it in all the pages. In a phone, only in the first one.
  const hasBanner = banner && (cover === 'column' || (cover !== 'title' && moment === 'start'))
  return (
    <Window form={form} part={part} className={layouts[cover] ?? 'layout'}>
      <Backdrop form={form} />
      <header className="layout__side layout__side--form">
        <Top language={form.language} isTrial={isTrial} apart={apart} />
        {hasBanner && <BannerImage banner={banner} />}
        <FormIntro form={form} closesAt={closesAt} score={score} moment={moment} />
        {progress && <div className="progress">{progress}</div>}
      </header>
      <div className="layout__main">
        <main className="page page--form">{children}</main>
        {footer ? <footer className="site-footer">{footer}</footer> : <End isTold={isTrial || isStopped} />}
      </div>
    </Window>
  )
}

interface PlainFrameProps extends Omit<Common, 'closesAt' | 'score'> {
  part: string
  /** Under its title, instead of what the form is about. */
  about: ReactNode
  footer: ReactNode
  apart: string
}

/** A page that is only read. It has the look of the form, but its cover is always the same. */
export function PlainFrame({ form, isTrial = false, part, about, footer, apart, children }: PlainFrameProps) {
  const { banner, logo } = form.look ?? {}
  return (
    <Window form={form} part={part} className="layout layout--top layout--results">
      <Backdrop form={form} />
      <header className="layout__side layout__side--form">
        <Top language={form.language} isTrial={isTrial} apart={apart} />
        {banner && <BannerImage banner={banner} />}
        <div className="form-intro">
          {logo && <Logo logo={logo} />}
          <div className="form-intro__text">
            <h1>{form.title}</h1>
            {about}
          </div>
        </div>
      </header>
      <div className="layout__main">
        <main className="page page--form results">{children}</main>
        <footer className="site-footer">{footer}</footer>
      </div>
    </Window>
  )
}

const Backdrop = ({ form: { look: { background } = {} } }: Pick<Common, 'form'>) =>
  background && (
    <img
      className="backdrop"
      src={imageAddress(background)}
      width={background.width}
      height={background.height}
      alt=""
      // In a phone it is not seen, and then it is not asked for.
      loading="lazy"
    />
  )

/** A page before the questions, only with what it is about. `children` is what begins it. */
export function FormCover({
  form,
  closesAt,
  score,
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
        <CoverIntro form={form} closesAt={closesAt} score={score} heading={heading} />
        {children}
      </main>
      <End isTold={isTrial} />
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
function Top({
  language,
  isTrial,
  apart,
}: {
  language: string
  isTrial: boolean
  apart?: string | undefined
}) {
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
      {isInside && <OpenApart address={apart} />}
      <Languages />
    </div>
  )
}

/** Out of the page where it is. What has been written stays in this one: most browsers do not share it. */
function OpenApart({ address }: { address: string | undefined }) {
  const { embedded: text } = useWords()
  const { slug } = useParams()
  return (
    <a className="form-top__open" href={address ?? `/${slug}`} target="_blank" rel="noopener noreferrer">
      <span>{text.open}</span>
      <Icon name="open" />
    </a>
  )
}

/** Inside another web, whose it is matters more than what it is made with. */
function End({ isTold }: { isTold: boolean }) {
  const institution = useInstitution()
  const {
    embedded: {
      whose: [before, after],
    },
    madeWith,
  } = useWords()
  return (
    <footer className="site-footer">
      {useIsInside() ? (
        <p>
          {before} <strong>{institution}</strong>
          {after}
        </p>
      ) : (
        <p>{madeWith}</p>
      )}
      <FootLinks />
      {!isTold && <Warning />}
    </footer>
  )
}

/** Who receives a strange form has to know what is never written in one, and who to tell. */
function Warning() {
  const { slug } = useParams()
  const isInside = useIsInside()
  const { takesReports } = useInstallation()
  const { report: text, embedded } = useWords()
  if (!takesReports || !slug) return null
  const address = `/${slug}/report`
  return (
    <p className="site-footer__warning">
      {text.warning}{' '}
      {isInside ? (
        <a href={address} target="_blank" rel="noopener noreferrer">
          {text.link} <span className="visually-hidden">({embedded.newTab})</span>
        </a>
      ) : (
        <Link to={address}>{text.link}</Link>
      )}
    </p>
  )
}
