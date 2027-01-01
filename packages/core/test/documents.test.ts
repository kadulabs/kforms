import { describe, expect, test } from 'vitest'
import {
  compareForms,
  documentProblem,
  documentsOf,
  type Form,
  type FormDocument,
  merge,
  mistakeText,
  newDocument,
  newForm,
  readForm,
  readFormFile,
  reviewForm,
  textsOf,
  translated,
  writeForm,
} from '../src/index.ts'

const [model, rules] = ['a', 'b'].map((letter) => letter.repeat(64)) as [string, string]
const contents = {
  [model]: 'data:application/octet-stream;base64,bW9kZWw=',
  [rules]: 'data:;base64,cnVsZXM=',
}
const letter: FormDocument = {
  id: 'letter',
  title: 'Modelo de carta',
  name: 'carta.docx',
  size: 24_000,
  sha256: model,
}
const call: FormDocument = { id: 'call', title: 'Bases', name: 'bases.pdf', size: 90_000, sha256: rules }

const formWith = (inBlock: FormDocument[], inQuestion: FormDocument[]): Form => ({
  ...newForm('Ayudas'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          documents: inBlock,
          questions: [{ id: 'signed', type: 'file', label: 'La carta, firmada', documents: inQuestion }],
        },
      ],
    },
  ],
})
const form = formWith([call], [letter])
const whatIsWrong = (wrong: Form) => {
  const read = readForm(wrong)
  return ('mistakes' in read ? read.mistakes : reviewForm(wrong)).map(mistakeText)
}

test('a block and a question can have some', () => {
  expect(whatIsWrong(form)).toEqual([])
  expect(documentsOf(form)).toEqual([
    { path: 'pages[0].blocks[0].documents[0]', document: call },
    { path: 'pages[0].blocks[0].questions[0].documents[0]', document: letter },
  ])
})

test('what is wrong', () => {
  expect(whatIsWrong(formWith([], [{ ...letter, title: ' ' }]))).toEqual([
    'pages[0].blocks[0].questions[0].documents[0].title: falta decir qué documento es.',
  ])
  expect(whatIsWrong(formWith([call, { ...letter, id: 'call' }], []))).toEqual([
    'pages[0].blocks[0].documents[1].id: «call» ya está en pages[0].blocks[0].documents[0].',
  ])
  const many = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ ...letter, id }))
  expect(whatIsWrong(formWith(many, []))).toEqual(['pages[0].blocks[0].documents: el máximo es de 5.'])
  expect(whatIsWrong(formWith([{ ...call, size: 11_000_000 }], []))).toEqual([
    'pages[0].blocks[0].documents[0].size: el máximo es 10000000.',
  ])
})

test('a page with only documents is not empty', () => {
  const [page] = form.pages
  const alone = {
    ...page!,
    id: 'other',
    title: 'Antes',
    blocks: [{ id: 'b', documents: [call], questions: [] }],
  }
  expect(whatIsWrong({ ...form, pages: [alone, { ...page!, title: 'Después' }] })).toEqual([])
})

test('what changes when there is another one', () => {
  expect(compareForms(formWith([call], []), form)).toMatchObject({
    changed: [{ different: ['documents'] }],
    different: [],
  })
})

test('their titles are translated, and not the names of the files', () => {
  expect(textsOf(form).filter(({ kind }) => kind === 'document')).toEqual([
    expect.objectContaining({ key: 'block.documents.call.title', text: 'Bases' }),
    expect.objectContaining({ key: 'signed.documents.letter.title', text: 'Modelo de carta' }),
  ])
  const texts = { 'block.documents.call.title': { text: 'Rules' } }
  const inEnglish = translated({ ...form, translations: { en: { offered: true, texts } } }, 'en')
  expect(documentsOf(inEnglish).map(({ document: { title, name } }) => [title, name])).toEqual([
    ['Rules', 'bases.pdf'],
    ['Modelo de carta', 'carta.docx'],
  ])
})

test('two people add one each, and change another one', () => {
  const other = { ...call, id: 'other', title: 'Guía' }
  const newer = { ...letter, sha256: rules, name: 'carta-2.docx', size: 25_000 }
  const mine = formWith([call, other], [{ ...letter, title: 'Carta' }])
  const theirs = formWith([call, { ...other, id: 'third' }], [newer])
  const { form: next, clashes } = merge(form, mine, theirs)
  expect(clashes).toEqual([])
  expect(documentsOf(next).map(({ document }) => document)).toEqual([
    call,
    { ...other, id: 'third' },
    other,
    { ...newer, title: 'Carta' },
  ])
})

describe('the file of a form', () => {
  test('has them inside', () => {
    const written = writeForm(form, {}, contents)
    expect(readFormFile(JSON.parse(written))).toEqual({ form, images: {}, documents: contents })
    expect(writeForm(formWith([], []), {}, contents)).not.toContain('base64')
  })

  test('without one of them it is not whole', () => {
    const read = readFormFile(JSON.parse(writeForm(form, {}, { [rules]: contents[rules]! })))
    expect('mistakes' in read && read.mistakes.map(mistakeText)).toEqual([
      'pages[0].blocks[0].questions[0].documents[0]: el fichero no trae ese documento.',
    ])
  })
})

test.each([
  ['modelo_de_autorizacion.docx', 'Modelo de autorizacion'],
  ['BASES 2027.pdf', 'BASES 2027'],
  ['guía.v2.pdf', 'Guía.v2'],
])('the title of %s', (name, title) => {
  expect(newDocument({ name, size: 3, sha256: model })).toMatchObject({ title, name })
})

test.each([
  ['carta.docx', 24_000, undefined],
  ['carta.docx', 10_000_001, 'too-heavy'],
  ['carta.docx', 0, 'empty-file'],
  ['carta.exe', 24_000, 'program'],
])('%s of %i bytes', (name, size, code) => {
  expect(documentProblem({ name, size })?.code).toBe(code)
})
