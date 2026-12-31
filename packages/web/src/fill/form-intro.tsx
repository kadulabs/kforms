import type { Banner, Form, FormLogo, OfferedScore } from '@kaduforms/core'
import type { Ref } from 'react'
import { cropOf } from '../look/apply.ts'
import { useLang, useWords } from '../words/reading-in.tsx'
import { Icon } from '../pages/parts.tsx'
import { altOf } from './alt.ts'
import { FormCard, hasCard } from './form-card.tsx'
import { imageAddress } from './picture.tsx'
import { LongText } from './rich-text.tsx'

/** What is said of a form without its questions. */
export type AboutForm = Pick<
  Form,
  | 'language'
  | 'title'
  | 'description'
  | 'format'
  | 'audience'
  | 'responsible'
  | 'contact'
  | 'look'
  | 'translations'
>

/** On its first page it says what it is about. Later, in a phone, only which one it is; and once it is sent, everywhere. */
export type Moment = 'start' | 'later' | 'end'

interface Props {
  form: AboutForm
  closesAt?: string | undefined
  score?: OfferedScore | undefined
  moment: Moment
}

/** The logo of the form, its title, and what it is about: where its look says. */
export function FormIntro({ form, closesAt, score, moment }: Props) {
  const { fill: text } = useWords()
  const langOf = useLang()
  const { title, look } = form
  const logo = look?.logo && <Logo logo={look.logo} />
  const isAll = moment !== 'end'
  const about = isAll && <About form={form} />
  const card = isAll && <FormCard form={form} closesAt={closesAt} score={score} />
  const className = `form-intro${moment === 'later' ? ' form-intro--later' : ''}`
  if (look?.cover === 'top')
    return (
      <div className={className}>
        {logo}
        <div className="form-intro__text">
          <h1 lang={langOf(title)}>{title}</h1>
          {about}
        </div>
        {card}
      </div>
    )
  if (look?.cover === 'title')
    return (
      <div className={className}>
        {logo}
        <h1 lang={langOf(title)}>{title}</h1>
        {isAll && (form.description || hasCard({ form, closesAt, score })) && (
          <details className="about">
            <summary>
              {text.about}
              <Icon name="menu" />
            </summary>
            {about}
            {card}
          </details>
        )}
      </div>
    )
  return (
    <div className={className}>
      {logo}
      <h1 lang={langOf(title)}>{title}</h1>
      {about}
      {card}
    </div>
  )
}

/** The same, for the page that there is before the questions. */
export function CoverIntro({
  form,
  closesAt,
  score,
  heading,
}: Omit<Props, 'moment'> & { heading?: Ref<HTMLHeadingElement> | undefined }) {
  const langOf = useLang()
  return (
    <>
      {form.look?.logo && <Logo logo={form.look.logo} />}
      <h1 ref={heading} tabIndex={-1} lang={langOf(form.title)}>
        {form.title}
      </h1>
      <About form={form} />
      <FormCard form={form} closesAt={closesAt} score={score} />
    </>
  )
}

const About = ({ form: { description, format } }: { form: AboutForm }) =>
  description && <LongText className="form-intro__about" text={description} marks={format?.description} />

export const Logo = ({ logo }: { logo: FormLogo }) => (
  <img
    className={`form-logo${logo.onDark ? ' form-logo--on-dark' : ''}`}
    src={imageAddress(logo)}
    width={logo.width}
    height={logo.height}
    alt={logo.alt?.trim() ?? ''}
  />
)

export const BannerImage = ({ banner, className = '' }: { banner: Banner; className?: string }) => (
  <img
    className={['banner', className, cropOf(banner)].filter(Boolean).join(' ')}
    src={imageAddress(banner)}
    width={banner.width}
    height={banner.height}
    alt={altOf(banner)}
  />
)
