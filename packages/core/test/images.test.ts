import { expect, test } from 'vitest'
import {
  type Block,
  compareForms,
  type Form,
  imagesOf,
  type Mistake,
  mistakeText,
  newForm,
  type Question,
  readForm,
  readFormFile,
  reviewForm,
  writeForm,
} from '../src/index.ts'

const [plan, rows, sign] = ['a', 'b', 'c'].map((letter) => letter.repeat(64)) as [string, string, string]
const contents = {
  [plan]: 'data:image/png;base64,cGxhbg==',
  [rows]: 'data:image/jpeg;base64,cm93cw==',
  [sign]: 'data:image/webp;base64,c2lnbg==',
}
const image = (sha256: string, more = {}) => ({ sha256, width: 800, height: 600, ...more })

const room: Question = {
  id: 'room',
  type: 'choice',
  label: '¿Dónde?',
  image: image(plan, { alt: 'Plano de la planta baja' }),
  options: [
    { id: 'rows', label: 'En filas', image: image(rows) },
    { id: 'none', label: 'Me da igual' },
  ],
}
const formWith = (block: Partial<Block>): Form => ({
  ...newForm('El edificio'),
  pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions: [room], ...block }] }],
})
const form = formWith({ image: image(sign, { decorative: true, wide: true }) })
const textsOf = (mistakes: Mistake[]) => mistakes.map(mistakeText)

test('a block, a question and an option can have one', () => {
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form)).toEqual([])
  expect(imagesOf(form).map(({ path, image: { sha256 } }) => [path, sha256])).toEqual([
    ['pages[0].blocks[0].image', sign],
    ['pages[0].blocks[0].questions[0].image', plan],
    ['pages[0].blocks[0].questions[0].options[0].image', rows],
  ])
})

test('it says what is seen, or that nothing is lost without it', () => {
  const blank = formWith({ image: image(sign, { alt: ' ' }), questions: [{ ...room, image: image(plan) }] })
  expect(textsOf(reviewForm(blank))).toEqual([
    'pages[0].blocks[0].image.alt: falta decir qué se ve, o que es sólo un adorno.',
    'pages[0].blocks[0].questions[0].image.alt: falta decir qué se ve, o que es sólo un adorno.',
  ])
})

test('a page with only an image is not empty', () => {
  const [page] = formWith({ questions: [], image: image(sign, { decorative: true }) }).pages
  const { pages } = form
  expect(
    reviewForm({
      ...form,
      pages: [
        { ...pages[0]!, title: 'Una' },
        { ...page!, id: 'other', title: 'Dos' },
      ],
    }),
  ).toEqual([])
})

test('what is not an image is said', () => {
  const read = readForm(formWith({ image: { ...image('../logo'), width: 0 } }))
  expect('mistakes' in read && textsOf(read.mistakes)).toEqual([
    'pages[0].blocks[0].image.sha256: tiene que ser la huella SHA-256 de su contenido: 64 cifras y letras de la «a» a la «f».',
    'pages[0].blocks[0].image.width: el mínimo es 1.',
  ])
})

test('what changes when there is another one', () => {
  const whatOf = (question: Question) =>
    compareForms(form, formWith({ image: form.pages[0]!.blocks[0]!.image!, questions: [question] }))
  const nothing = { added: [], removed: [], changed: [], different: [] }
  expect(whatOf(structuredClone(room))).toEqual(nothing)
  expect(whatOf({ ...room, image: image(sign) }).changed[0]!.different).toEqual(['image'])
  expect(
    whatOf({ ...room, options: room.options.with(0, { id: 'rows', label: 'En filas' }) }).changed[0]!
      .different,
  ).toEqual(['options'])
  expect(compareForms(form, formWith({}))).toEqual({ ...nothing, different: ['parts'] })
})

test('a file has them inside, once each one', () => {
  const twice = formWith({ image: image(plan, { decorative: true }) })
  const written = writeForm(twice, contents)
  expect(Object.keys((JSON.parse(written) as { images: object }).images)).toEqual([plan, rows])
  expect(readFormFile(JSON.parse(written))).toEqual({
    form: twice,
    images: { [plan]: contents[plan], [rows]: contents[rows] },
    documents: {},
  })
  expect(writeForm(formWith({ questions: [] }), contents)).not.toContain('"images"')
})

test('a file without one of them is not whole', () => {
  const written = JSON.parse(
    writeForm(form, { [plan]: contents[plan]!, [rows]: 'https://example.org/filas.jpg' }),
  ) as object
  const read = readFormFile(written)
  expect('mistakes' in read && textsOf(read.mistakes)).toEqual([
    'pages[0].blocks[0].image: el fichero no trae esa imagen, o no es un JPG, un PNG o un WebP.',
    'pages[0].blocks[0].questions[0].options[0].image: el fichero no trae esa imagen, o no es un JPG, un PNG o un WebP.',
  ])
  expect(readFormFile({ ...form, images: undefined })).toHaveProperty('mistakes')
  for (const value of [null, 3, [], 'text']) expect(readFormFile(value)).toHaveProperty('mistakes')
})
