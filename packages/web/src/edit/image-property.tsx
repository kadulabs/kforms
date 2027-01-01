import { type Block, change, findPart, type Image, type OptionImage, type Question } from '@kaduforms/core'
import { Fragment, type ReactNode, type RefObject, useId, useRef, useState } from 'react'
import { imageAddress } from '../fill/picture.tsx'
import { messages } from '../messages.ts'
import { Icon } from '../pages/parts.tsx'
import { useField } from './company-context.ts'
import { useEditor } from './context.ts'
import { CheckProperty, EitherProperty, TextProperty } from './fields.tsx'
import { ids } from './ids.ts'
import { accepted, longestSide, useSendImage } from './images.ts'
import { useFocus } from './use-focus.ts'
import type { Sender } from './use-sending.ts'

const text = messages.edit.properties.image

interface ImageProps {
  part: Question | Block
  /** What else can be added, if there is none of it yet. */
  others: { name: string; button: ReactNode }[]
}

/** The image of a question, or of a block. */
export function ImageProperty({ part, others }: ImageProps) {
  const { write, update } = useEditor()
  const { id, image } = part
  const label = useId()
  const buttons = buttonsOf(label)
  const focusOn = useFocus()
  const chooser = useRef<HTMLInputElement>(null)
  const sender = useSendImage(longestSide.ofQuestion, (kept) => {
    focusOn(ids.imageText, buttons.cancel)
    update((form) => {
      const before = findPart(form, id)?.part as Question | Block | undefined
      // What was seen in the other one is not what is seen in this one.
      const { alt: _, ...rest } = before?.image ?? { wide: 'questions' in part }
      return change(form, id, { image: { ...rest, ...kept } })
    })
  })
  const set = (changes: Partial<{ [Name in keyof Image]: Image[Name] | undefined }>, field?: string) => {
    const next = Object.entries({ ...image!, ...changes }).filter(([, value]) => value !== undefined)
    write(id, { image: Object.fromEntries(next) as Image }, field)
  }
  const buttonsOfOthers = others.map(({ name, button }) => <Fragment key={name}>{button}</Fragment>)
  return (
    <div className="props__own" role="group" aria-labelledby={label}>
      <p className="question__label" id={label}>
        {image || sender.sending ? text.title : text.titleOf([text.title, ...others.map(({ name }) => name)])}
      </p>
      <Chooser
        chooser={chooser}
        accept={accepted}
        onChoose={(file) => {
          focusOn(buttons.cancel)
          sender.send(file)
        }}
      />
      <Sent
        image={image}
        sender={sender}
        buttons={buttons}
        focusOn={focusOn}
        onChange={() => chooser.current?.click()}
        onRemove={() => write(id, { image: undefined })}
      >
        <div className="media__add">
          <button
            type="button"
            className="choices__add"
            id={buttons.add}
            onClick={() => chooser.current?.click()}
          >
            <Icon name="picture" />
            {text.add}
          </button>
          {buttonsOfOthers}
        </div>
      </Sent>
      {image && !sender.sending && (
        <>
          {!image.decorative && (
            <TextProperty
              id={ids.imageText}
              label={text.alt}
              help={text.altHelp}
              rows={2}
              value={image.alt}
              onChange={(alt) => set({ alt: alt || undefined }, 'image')}
            />
          )}
          <CheckProperty
            label={text.decorative}
            help={text.decorativeHelp}
            isChecked={image.decorative ?? false}
            onChange={(isDecorative) => set({ decorative: isDecorative || undefined })}
          />
          <EitherProperty
            id="image-size"
            label={text.size}
            names={[text.small, text.wide]}
            value={image.wide ?? false}
            onChange={(isWide) => set({ wide: isWide || undefined })}
          />
          {others.length > 0 && <div className="media__add">{buttonsOfOthers}</div>}
        </>
      )}
    </div>
  )
}

interface OptionProps {
  /** The identifiers of the question and of its option. */
  question: string
  option: string
  /** What the option says. */
  name: string
  image: OptionImage | undefined
  onChange: (image: OptionImage | undefined, field?: string) => void
}

/** The image of an option: a button beside its description, and under it what can be done with the one that it has. */
export function OptionImageProperty({ question, option, name, image, onChange }: OptionProps) {
  const { update } = useEditor()
  const [isOpen, setIsOpen] = useState(false)
  const label = useId()
  const buttons = buttonsOf(label)
  const alt = ids.imageOf(ids.option(option))
  const { undecided } = useField(alt)
  const focusOn = useFocus()
  const chooser = useRef<HTMLInputElement>(null)
  const sender = useSendImage(longestSide.ofOption, (kept) => {
    setIsOpen(true)
    focusOn(alt, buttons.cancel)
    update((form) => {
      const part = findPart(form, question)?.part
      if (!part || !('type' in part) || (part.type !== 'choice' && part.type !== 'choices')) return form
      const options = part.options.map((each) => (each.id === option ? { ...each, image: kept } : each))
      return change(form, question, { options })
    })
  })
  const isUsed = Boolean(((isOpen || undecided) && image) || sender.sending || sender.problem)
  return (
    <>
      <button
        type="button"
        className="choice__image"
        id={buttons.add}
        title={image ? text.changeIt : text.addIt}
        aria-label={image ? text.ofOption(name) : text.addTo(name)}
        aria-expanded={image ? isUsed : undefined}
        onClick={() => (image ? setIsOpen(!isOpen) : chooser.current?.click())}
      >
        {image ? <img src={imageAddress(image)} alt="" /> : <Icon name="picture" />}
      </button>
      <Chooser
        chooser={chooser}
        accept={accepted}
        onChoose={(file) => {
          focusOn(buttons.cancel)
          sender.send(file)
        }}
      />
      {isUsed && (
        <div className="choice__panel" role="group" aria-labelledby={label}>
          <p className="question__label" id={label}>
            {text.ofOption(name)}
          </p>
          <Sent
            image={image}
            sender={sender}
            buttons={buttons}
            focusOn={focusOn}
            onChange={() => chooser.current?.click()}
            onRemove={() => {
              setIsOpen(false)
              onChange(undefined)
            }}
          />
          {image && !sender.sending && (
            <TextProperty
              id={alt}
              label={text.alt}
              help={text.optionAltHelp(name)}
              rows={2}
              value={image.alt}
              onChange={(value) => {
                const { alt: _, ...rest } = image
                onChange({ ...rest, ...(value && { alt: value }) }, 'image')
              }}
            />
          )}
        </div>
      )}
    </>
  )
}

/** The identifiers of the buttons that take the place of each other. */
export const buttonsOf = (id: string) => ({
  add: `${id}-add`,
  change: `${id}-change`,
  cancel: `${id}-cancel`,
})

interface ChooserProps {
  chooser: RefObject<HTMLInputElement | null>
  /** Without it, any file. */
  accept?: string[]
  onChoose: (file: File) => void
}

/** The window of the browser to choose one. */
export const Chooser = ({ chooser, accept, onChoose }: ChooserProps) => (
  <input
    ref={chooser}
    type="file"
    hidden
    accept={accept?.join(',')}
    onChange={({ target }) => {
      const file = target.files?.[0]
      if (file) onChoose(file)
      // To choose the same one again is also a change.
      target.value = ''
    }}
  />
)

interface SentProps {
  image: Pick<OptionImage, 'sha256' | 'width' | 'height'> | undefined
  /** Its name, when there is more than one in sight. */
  what?: string
  thumb?: string | undefined
  sender: ReturnType<typeof useSendImage>
  buttons: ReturnType<typeof buttonsOf>
  focusOn: (id: string) => void
  onChange: () => void
  onRemove: () => void
  /** What there is when there is none. */
  children?: ReactNode
}

/** The one that there is, or the one that is on its way. */
export function Sent({
  image,
  what,
  thumb = '',
  sender,
  buttons,
  focusOn,
  onChange,
  onRemove,
  children,
}: SentProps) {
  const { sending, problem, cancel } = sender
  return (
    <>
      {sending ? (
        <SendingLine
          icon="picture"
          sending={sending}
          id={buttons.cancel}
          onCancel={() => {
            focusOn(image ? buttons.change : buttons.add)
            cancel()
          }}
        />
      ) : image ? (
        <div className="media__one">
          <img className={`media__thumb ${thumb}`} src={imageAddress(image)} alt="" />
          <span className="media__name">
            {text.measures(image.width, image.height)}
            <small>{text.pixels}</small>
          </span>
          <span className="media__actions">
            <button
              type="button"
              className="link-button"
              id={buttons.change}
              aria-label={what && text.changeThat(what)}
              onClick={onChange}
            >
              {text.change}
            </button>
            <button
              type="button"
              className="link-button"
              aria-label={what && text.removeThat(what)}
              onClick={() => {
                focusOn(buttons.add)
                onRemove()
              }}
            >
              {text.remove}
            </button>
          </span>
        </div>
      ) : (
        children
      )}
      <WhatIsWrong problem={problem} />
    </>
  )
}

interface SendingProps {
  icon: 'picture' | 'sheet'
  sending: NonNullable<Sender['sending']>
  /** Of its button. */
  id: string
  onCancel: () => void
}

/** The one that is on its way. */
export const SendingLine = ({ icon, sending, id, onCancel }: SendingProps) => (
  <div className="media__one">
    <span className="media__thumb">
      <Icon name={icon} />
    </span>
    <span className="media__name">
      {sending.name}
      <small>{text.sending(Math.round(sending.part * 100))}</small>
    </span>
    <button type="button" className="link-button" id={id} onClick={onCancel}>
      {text.cancel}
    </button>
    <progress
      className="file__bar"
      value={sending.part}
      max={1}
      aria-label={text.sendingWhat(sending.name)}
    />
  </div>
)

/** Why the last one has not arrived. */
export const WhatIsWrong = ({ problem }: { problem: string | undefined }) => (
  <div role="alert">
    {problem && (
      <p className="question__error">
        <Icon name="alert" />
        <span>
          <span className="visually-hidden">{messages.fill.error}</span> {problem}
        </span>
      </p>
    )}
  </div>
)
