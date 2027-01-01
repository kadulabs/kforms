import { type Form, Outline } from './form.ts'
import { type ImageContents, imagesOf } from './images.ts'
import { Background, Banner, FormLogo, FormLook } from './look.ts'
import { questionTypes } from './questions/index.ts'
import { Mark } from './questions/format.ts'
import { Image } from './questions/image.ts'
import { Option } from './questions/options.ts'
import { columnSchemas } from './questions/table.ts'
import { Video } from './questions/video.ts'
import { OwnState } from './request.ts'
import { Translation, type Translations, translationsInOrder } from './translations.ts'

const { items: Page } = Outline.properties.pages
const { team: Team } = Outline.properties
const { items: Block } = Page.properties.blocks
const schemas = [
  Outline,
  FormLook,
  Banner,
  FormLogo,
  Background,
  Page,
  Team,
  Block,
  ...Object.values(questionTypes).map(({ schema }) => schema),
  ...Object.values(questionTypes).flatMap(({ schema: { properties } }) =>
    'answerKey' in properties ? [properties.answerKey] : [],
  ),
  ...Object.values(columnSchemas),
  Option,
  Image,
  Video,
  Mark,
  Translation,
  OwnState,
]
/** What says which one it is goes first. The rest, as the format describes it. */
const names = [
  ...new Set([
    'id',
    'question',
    'type',
    'label',
    ...schemas.flatMap(({ properties }) => Object.keys(properties)),
  ]),
]

/** The ones that are not of a part, such as what is said of a question of before, go after the ones that are. */
const placeOf = (name: string) => (names.includes(name) ? names.indexOf(name) : names.length)

/** The same thing, with its properties always in the same order: a database can forget it. */
export function inOrder<Value>(value: Value): Value {
  if (Array.isArray(value)) return value.map(inOrder) as Value
  if (typeof value !== 'object' || value === null) return value
  const properties = Object.entries(value)
    .filter(([, inside]) => inside !== undefined)
    .toSorted(([one], [other]) => placeOf(one) - placeOf(other) || (one < other ? -1 : 1))
  return Object.fromEntries(properties.map(([name, inside]) => [name, inOrder(inside)])) as Value
}

/** Their names are not the ones of the format, and they are already in order. */
const ofTranslations = (translations: Translations): Translations =>
  Object.fromEntries(
    Object.entries(translations).map(([language, { texts, ...rest }]) => [
      language,
      {
        ...rest,
        texts: Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, inOrder(text)])),
      },
    ]),
  )

/** What goes to a file. Two that say the same thing are the same text, and `readFormFile` reads it. */
export function writeForm(form: Form, images: ImageContents = {}): string {
  const used = new Set(imagesOf(form).map(({ image }) => image.sha256))
  const contents = [...used].toSorted().flatMap((sha256) => {
    const content = images[sha256]
    return content ? [[sha256, content]] : []
  })
  const { translations: _, ...original } = form
  const translations = translationsInOrder(form)
  // The images take a lot of room, so they go after what a person can read.
  const file = {
    ...inOrder(original),
    ...(translations && { translations: ofTranslations(translations) }),
    ...(contents.length > 0 && { images: Object.fromEntries(contents) as ImageContents }),
  }
  return `${JSON.stringify(file, null, 2)}\n`
}
