import { expect, test } from 'vitest'
import {
  compareForms,
  type Form,
  imagesOf,
  type FormLook,
  type Mistake,
  mistakeText,
  newForm,
  readForm,
  readFormFile,
  reviewForm,
  writeForm,
} from '../src/index.ts'

const [tents, badge, lights] = ['a', 'b', 'c'].map((letter) => letter.repeat(64)) as [string, string, string]
const contents = {
  [tents]: 'data:image/jpeg;base64,dGVudHM=',
  [badge]: 'data:image/png;base64,YmFkZ2U=',
  [lights]: 'data:image/webp;base64,bGlnaHRz',
}
const image = (sha256: string, more = {}) => ({ sha256, width: 1600, height: 1000, ...more })
const whole: FormLook = {
  theme: 'own',
  color: '#ffd400',
  backdrop: 'deep',
  cover: 'top',
  banner: image(tents, { alt: 'Tres carpas de noche', focus: 'bottom-right' }),
  logo: image(badge, { alt: 'Ciencia en la calle', onDark: true }),
  background: image(lights),
}
const formWith = (look: unknown): Form => ({
  ...newForm('Las jornadas'),
  look: look as FormLook,
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'who', type: 'text', label: '¿Quién?' }] }],
    },
  ],
})
const textsOf = (mistakes: Mistake[]) => mistakes.map(mistakeText)
const textsOfReading = (look: unknown) => {
  const read = readForm(formWith(look))
  return 'mistakes' in read ? textsOf(read.mistakes) : []
}

test('a form can have its own look', () => {
  const form = formWith(whole)
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form)).toEqual([])
  expect(imagesOf(form).map(({ path, image: { sha256 } }) => [path, sha256])).toEqual([
    ['look.banner', tents],
    ['look.logo', badge],
    ['look.background', lights],
  ])
})

test('what is not a look is said', () => {
  expect(textsOfReading({ theme: 'pink', color: 'red', cover: 'left', font: 'Arial' })).toEqual([
    'look.font: esa propiedad no existe.',
    'look.theme: tiene que ser uno de estos: sea, forest, sand, brick, plum, slate, sun, night, own.',
    'look.color: tiene que ser un color, como #2b50ec, en minúsculas.',
    'look.cover: tiene que ser uno de estos: column, top, page, title.',
  ])
  expect(textsOfReading({ background: image(lights, { alt: 'Unas luces' }) })).toEqual([
    'look.background.alt: esa propiedad no existe.',
  ])
})

test('it says what is seen over the title, unless it is not seen there', () => {
  const missing = ['look.banner.alt: falta decir qué se ve, o que es sólo un adorno.']
  expect(textsOf(reviewForm(formWith({ banner: image(tents) })))).toEqual(missing)
  expect(reviewForm(formWith({ banner: image(tents, { decorative: true }) }))).toEqual([])
  expect(reviewForm(formWith({ cover: 'title', banner: image(tents) }))).toEqual([])
  // What the logo says can be what the title says.
  expect(reviewForm(formWith({ logo: image(badge) }))).toEqual([])
})

test('its file has its images', () => {
  const form = formWith(whole)
  const file = writeForm(form, contents)
  expect(readFormFile(JSON.parse(file))).toEqual({ form, images: contents, documents: {} })
  const names = Object.keys((JSON.parse(file) as Form).look!)
  expect(names).toEqual(['theme', 'color', 'backdrop', 'cover', 'banner', 'logo', 'background'])
  const { [badge]: _, ...others } = contents
  const read = readFormFile(JSON.parse(writeForm(form, others)))
  expect('mistakes' in read && textsOf(read.mistakes)).toEqual([
    'look.logo: el fichero no trae esa imagen, o no es un JPG, un PNG o un WebP.',
  ])
})

test('to change it does not change the data of the form', () => {
  const [plain, sea] = [formWith(undefined), formWith({ theme: 'sea' })]
  expect(compareForms(plain, sea).different).toEqual(['look'])
  expect(compareForms(sea, sea).different).toEqual([])
})
