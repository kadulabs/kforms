import { expect, test } from 'vitest'
import {
  type Answers,
  type Form,
  newForm,
  type Question,
  questionTypes,
  readPrefill,
  writePrefill,
} from '../src/index.ts'

const options = [
  { id: 'red', label: 'Rojo' },
  { id: 'blue', label: 'Azul' },
  { id: 'other', label: 'Otro', asksWhich: true },
]
const formWith = (...questions: Question[]): Form => {
  const form = newForm('Prueba')
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}
const form = formWith(
  { id: 'name', type: 'text', label: 'Nombre', minLength: 5 },
  { id: 'total', type: 'number', label: 'Cuántas personas', decimals: 1 },
  { id: 'day', type: 'date', label: 'Día' },
  { id: 'email', type: 'email', label: 'Correo' },
  { id: 'colour', type: 'choice', label: 'Color', options },
  { id: 'colours', type: 'choices', label: 'Colores', options, minChoices: 2 },
  { id: 'first-time', type: 'yes-no', label: 'Primera vez' },
  { id: 'liked', type: 'rating', label: 'Valoración' },
  { id: 'again', type: 'nps', label: 'Recomendación' },
  {
    id: 'opinions',
    type: 'matrix',
    label: 'Opiniones',
    required: true,
    rows: [
      { id: 'food', label: 'Comida' },
      { id: 'place', label: 'Sitio' },
    ],
    options: options.slice(0, 2),
  },
  { id: 'order', type: 'ranking', label: 'Orden', options: options.slice(0, 2) },
  { id: 'letter', type: 'file', label: 'Carta' },
)
const read = (link: string) => readPrefill(form, [...new URLSearchParams(link)])
const write = (answers: Answers) => new URLSearchParams(writePrefill(form, answers)).toString()

test('what is written in a link is what is read from it', () => {
  const answers: Answers = {
    name: 'Núñez & hijos, 100 % #1 = +34\nemoji 🎈',
    total: -1.5,
    day: '2027-03-15',
    email: 'ana@example.org',
    colour: { option: 'other', text: 'Verde & gris' },
    colours: [{ option: 'red' }, { option: 'other', text: 'Lila' }],
    'first-time': false,
    liked: 4,
    again: 0,
    opinions: { food: 'red', place: 'blue' },
    order: ['blue', 'red'],
  }
  const link = write({ ...answers, letter: [{ id: 'x', name: 'carta.pdf', size: 3 }] })
  expect(link).toMatchInlineSnapshot(
    `"name=N%C3%BA%C3%B1ez+%26+hijos%2C+100+%25+%231+%3D+%2B34%0Aemoji+%F0%9F%8E%88&total=-1.5&day=2027-03-15&email=ana%40example.org&colour=other&colour.other=Verde+%26+gris&colours=red&colours=other&colours.other=Lila&first-time=no&liked=4&again=0&opinions.food=red&opinions.place=blue&order=blue&order=red"`,
  )
  // In a text of one line, there is only one.
  expect(read(link)).toEqual({ ...answers, name: 'Núñez & hijos, 100 % #1 = +34 emoji 🎈' })
  expect(new URL(`https://forms.example.org/prueba#${link}`).hash).toBe(`#${link}`)
  expect(write({})).toBe('')
})

test('no type of question is left out of these', () => {
  const types = form.pages[0]!.blocks[0]!.questions.map(({ type }) => type)
  expect(types.toSorted()).toEqual(Object.keys(questionTypes).toSorted())
})

test('somebody can write it by hand, also half done', () => {
  expect(read('total=2,5')).toEqual({ total: 2.5 })
  expect(read('name=Ana')).toEqual({ name: 'Ana' })
  expect(read('colours=blue')).toEqual({ colours: [{ option: 'blue' }] })
  expect(read('opinions.place=red')).toEqual({ opinions: { place: 'red' } })
})

test('what the form does not have, or does not accept, is as if it was not there', () => {
  expect(read('')).toEqual({})
  expect(read('main')).toEqual({})
  expect(read('nothing=1&constructor=2&__proto__=3')).toEqual({})
  expect(read('total=many&day=tomorrow&email=ana&first-time=constructor&liked=9&again=-1')).toEqual({})
  expect(read('colour=green')).toEqual({})
  expect(read('colours=green&colours=red')).toEqual({ colours: [{ option: 'red' }] })
  expect(read('opinions.food=green&opinions.drink=red&opinions.place=red')).toEqual({
    opinions: { place: 'red' },
  })
  expect(read('order=red')).toEqual({})
  expect(read('letter=carta.pdf')).toEqual({})
  // It asks which one, and it does not say it.
  expect(read('colour=other')).toEqual({})
})
