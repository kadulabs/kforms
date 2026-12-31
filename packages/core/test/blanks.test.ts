import { expect, test } from 'vitest'
import { blanksOf, type Form, newForm, newPage, newQuestion } from '../src/index.ts'

const formula = 'Es [a, b] y [tu grupo]'
const form: Form = {
  ...newForm('Inscripción a [la actividad]'),
  description: 'Es el [día], en [sitio].\nQuedan [1, 2] y [] plazas [sin cerrar.',
  contact: '[tu correo]',
  pages: [
    {
      ...newPage(),
      id: 'one',
      blocks: [
        {
          id: 'block',
          title: '[Primera parte]',
          video: { url: 'https://example.org/v.mp4', title: 'Qué es', transcript: '[Música] Hola.' },
          questions: [
            {
              ...newQuestion('text'),
              id: 'interval',
              label: formula,
              format: { label: [{ from: 3, to: 9, math: '[a, b]' }] },
            },
            {
              ...newQuestion('choice'),
              id: 'when',
              label: '¿Cuándo?',
              options: [
                { id: 'a', label: '[Lunes 1, de 10:00 a 12:00]' },
                { id: 'b', label: 'Otro día' },
              ],
            },
          ],
        },
      ],
    },
  ],
}

test('what is left to be written, in the order in which it is read', () => {
  expect(blanksOf(form).map(({ key, text }) => [key, text])).toEqual([
    ['title', '[la actividad]'],
    ['description', '[día]'],
    ['description', '[sitio]'],
    ['contact', '[tu correo]'],
    ['block.title', '[Primera parte]'],
    ['interval.label', '[tu grupo]'],
    ['when.options.a.label', '[Lunes 1, de 10:00 a 12:00]'],
  ])
})

test('nothing, in a form that says everything', () => {
  expect(blanksOf(newForm('Encuesta'))).toEqual([])
})
