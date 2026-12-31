import {
  type Background,
  type Banner,
  changeLook,
  type Cover,
  covers,
  type Focus,
  type FormLogo,
  themes,
} from '@kforms/core'
import { type ReactNode, useId, useRef } from 'react'
import { BannerImage } from '../fill/form-intro.tsx'
import { imageAddress } from '../fill/picture.tsx'
import { readColour } from '../look/colour.ts'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useEditor } from './context.ts'
import { CoverDrawing } from './cover-drawing.tsx'
import { CheckProperty, TextProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { buttonsOf, Chooser, Sent } from './image-property.tsx'
import { longestSide, useSendImage } from './images.ts'
import { OwnColour, useOwnColour } from './own-colour.tsx'
import { useFocus } from './use-focus.ts'

const text = messages.edit.look
const ofImage = messages.edit.properties.image

/** On the right: how the form looks. Without anything of this, it looks as all the ones of the university. */
export function LookProperties() {
  const { state, writeLook } = useEditor()
  const { look } = state.form
  const focusOn = useFocus()
  return (
    <>
      <ThemeProperty />
      <CoverProperty />
      <BannerProperty />
      <LogoProperty />
      <BackgroundProperty />
      {look && (
        <div className="props__own">
          <button
            type="button"
            className="choices__add"
            onClick={() => {
              focusOn(ids.firstProperty)
              writeLook(undefined)
            }}
          >
            <Icon name="undo" />
            {text.reset}
          </button>
        </div>
      )}
    </>
  )
}

function ThemeProperty() {
  const { state, writeLook } = useEditor()
  const { look } = state.form
  const { theme } = look ?? {}
  const own = useOwnColour()
  const list = useRef<HTMLDivElement>(null)
  /** The colour of the one that was chosen is only in the styles. */
  const colourNow = () => {
    const chosen = list.current!.querySelector(`.theme--${theme ?? 'university'}`)!
    return readColour(getComputedStyle(chosen).getPropertyValue('--brand')) ?? '#2b50ec'
  }
  const item = (name: typeof theme, label: string, className: string, detail?: string) => (
    <label key={label} className={`theme ${className}`} style={name === 'own' ? own.style : undefined}>
      <input
        className="visually-hidden"
        type="radio"
        name="theme"
        id={name === undefined ? ids.firstProperty : `theme-${name}`}
        checked={theme === name}
        onChange={() =>
          name === 'own'
            ? own.start(colourNow())
            : writeLook({ theme: name, color: undefined, backdrop: undefined })
        }
      />
      <span className={`theme__sample${name === 'own' && !own.last ? ' theme__sample--any' : ''}`} />
      <span className="theme__name">
        {label}
        {detail && <small>{detail}</small>}
      </span>
    </label>
  )
  return (
    <>
      <fieldset className="prop">
        <legend className="question__label">{text.theme}</legend>
        <div className="themes" ref={list}>
          {item(undefined, text.ofUniversity, 'theme--university theme--line', text.usual)}
          {themes.map((name) => item(name, text.themes[name], `theme--${name}`))}
          {item('own', text.own, `theme--line theme--own backdrop--${look?.backdrop ?? 'soft'}`)}
        </div>
      </fieldset>
      {theme === 'own' && <OwnColour />}
    </>
  )
}

function CoverProperty() {
  const { state, writeLook } = useEditor()
  const { cover = 'column' } = state.form.look ?? {}
  const help = useId()
  return (
    <fieldset className="prop" aria-describedby={help}>
      <legend className="question__label">{text.cover}</legend>
      <div className="covers">
        {covers.map((name) => (
          <label key={name} className="covers__item">
            <input
              className="visually-hidden"
              type="radio"
              name="cover"
              checked={cover === name}
              onChange={() => writeLook({ cover: name === 'column' ? undefined : name })}
            />
            <CoverDrawing cover={name} />
            <span className="covers__name">{text.covers[name].name}</span>
          </label>
        ))}
      </div>
      <p className="prop__help" id={help}>
        {text.covers[cover].help}
      </p>
    </fieldset>
  )
}

type LookImages = { banner: Banner; logo: FormLogo; background: Background }

interface LookImageProps<Name extends keyof LookImages> {
  name: Name
  /** What is still true of it when another one takes its place. */
  keeping?: (before: LookImages[Name]) => Partial<LookImages[Name]>
  longest?: number
  thumb?: string
  /** For when there is none. */
  help?: ReactNode
  children?: (image: LookImages[Name]) => ReactNode
}

/** One of the images of the look. `children` is what can be said of the one that there is. */
function LookImage<Name extends keyof LookImages>({
  name,
  keeping,
  longest = longestSide.ofQuestion,
  thumb,
  help,
  children,
}: LookImageProps<Name>) {
  const { state, writeLook, update } = useEditor()
  const image = state.form.look?.[name] as LookImages[Name] | undefined
  const label = useId()
  const buttons = buttonsOf(label)
  const focusOn = useFocus()
  const chooser = useRef<HTMLInputElement>(null)
  const sender = useSendImage(longest, (kept) => {
    focusOn(buttons.change, buttons.cancel)
    update((form) => {
      const before = form.look?.[name] as LookImages[Name] | undefined
      return changeLook(form, { [name]: { ...(before && keeping?.(before)), ...kept } })
    })
  })
  return (
    <div className="props__own" role="group" aria-labelledby={label}>
      <p className="question__label" id={label}>
        {text.images[name]}
      </p>
      <Chooser
        chooser={chooser}
        onChoose={(file) => {
          focusOn(buttons.cancel)
          sender.send(file)
        }}
      />
      <Sent
        image={image}
        what={text.images[name]}
        thumb={thumb}
        sender={sender}
        buttons={buttons}
        focusOn={focusOn}
        onChange={() => chooser.current?.click()}
        onRemove={() => writeLook({ [name]: undefined })}
      >
        <div className="media__add">
          <button
            type="button"
            className="choices__add"
            id={buttons.add}
            aria-describedby={label}
            onClick={() => chooser.current?.click()}
          >
            <Icon name="picture" />
            {ofImage.add}
          </button>
        </div>
      </Sent>
      {image && !sender.sending && children?.(image)}
      {help && <p className="prop__help">{help}</p>}
    </div>
  )
}

/** In pixels, from side to side: with less, it is not seen well in that place. */
const enough: Record<Cover, number> = { column: 800, top: 1600, page: 1600, title: 0 }
const places = [
  ['top-left', 'top', 'top-right'],
  ['left', undefined, 'right'],
  ['bottom-left', 'bottom', 'bottom-right'],
].flat() as (Focus | undefined)[]
/** The shape that it has in a computer, and in a phone. */
const shapes: Record<Cover, [string, string]> = {
  column: ['crops__column', ''],
  top: ['crops__wide', ''],
  page: ['crops__half', 'crops__cover'],
  title: ['', ''],
}

function BannerProperty() {
  const { state, writeLook } = useEditor()
  const { cover = 'column' } = state.form.look ?? {}
  const help = useId()
  return (
    <LookImage name="banner" keeping={({ decorative }) => ({ ...(decorative && { decorative }) })}>
      {(banner) => {
        if (cover === 'title')
          return <p className="prop__help">{text.unusedBanner(text.covers.title.name)}</p>
        const set = (changes: { [Name in keyof Banner]?: Banner[Name] | undefined }, field?: string) => {
          const next = Object.entries({ ...banner, ...changes }).filter(([, value]) => value !== undefined)
          writeLook({ banner: Object.fromEntries(next) as Banner }, field)
        }
        return (
          <>
            <TooSmall width={banner.width} enough={enough[cover]} />
            <fieldset className="prop" aria-describedby={help}>
              <legend className="question__label">{text.focus}</legend>
              <div className="crop__picture">
                <img src={imageAddress(banner)} width={banner.width} height={banner.height} alt="" />
                <div className="crop__grid">
                  {places.map((place) => (
                    <label key={place ?? 'center'} className="crop__cell">
                      <input
                        className="visually-hidden"
                        type="radio"
                        name="focus"
                        aria-label={text.focuses[place ?? 'center']}
                        checked={banner.focus === place}
                        onChange={() => set({ focus: place })}
                      />
                    </label>
                  ))}
                </div>
              </div>
              <p className="prop__help" id={help}>
                {text.focusHelp}
              </p>
            </fieldset>
            <div className="crops">
              {[text.inComputer, text.inPhone].map((device, index) => (
                <figure key={device}>
                  <BannerImage banner={{ ...banner, decorative: true }} className={shapes[cover][index]!} />
                  <figcaption>{device}</figcaption>
                </figure>
              ))}
            </div>
            {!banner.decorative && (
              <TextProperty
                id={ids.imageText}
                label={ofImage.alt}
                help={ofImage.altHelp}
                rows={2}
                value={banner.alt}
                onChange={(alt) => set({ alt: alt || undefined }, 'banner')}
              />
            )}
            <CheckProperty
              label={ofImage.decorative}
              help={ofImage.decorativeHelp}
              isChecked={banner.decorative ?? false}
              onChange={(isDecorative) => set({ decorative: isDecorative || undefined })}
            />
          </>
        )
      }}
    </LookImage>
  )
}

function LogoProperty() {
  const { state, writeLook } = useEditor()
  const isOnDark = state.form.look?.logo?.onDark ?? false
  return (
    <LookImage
      name="logo"
      longest={longestSide.ofOption}
      keeping={({ alt }) => ({ ...(alt && { alt }) })}
      thumb={`media__thumb--logo${isOnDark ? ' media__thumb--on-dark' : ''}`}
      help={text.logoHelp}
    >
      {({ alt, onDark, ...file }) => (
        <>
          <CheckProperty
            label={text.onDark}
            help={text.onDarkHelp}
            isChecked={isOnDark}
            onChange={(isDark) =>
              writeLook({ logo: { ...file, ...(alt && { alt }), ...(isDark && { onDark: true }) } })
            }
          />
          <TextProperty
            id="logo-says"
            label={text.logoSays}
            help={text.logoSaysHelp}
            value={alt}
            onChange={(says) =>
              writeLook({ logo: { ...file, ...(says && { alt: says }), ...(onDark && { onDark }) } }, 'logo')
            }
          />
        </>
      )}
    </LookImage>
  )
}

const BackgroundProperty = () => (
  <LookImage name="background" help={text.backgroundHelp}>
    {({ width }) => <TooSmall width={width} enough={1600} />}
  </LookImage>
)

/** It can be used, but it will not look well. */
const TooSmall = ({ width, enough: least }: { width: number; enough: number }) =>
  width < least && (
    <p className="media__warning">
      <Icon name="alert" />
      {text.tooSmall(least)}
    </p>
  )
