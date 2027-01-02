import { expect, test } from 'vitest'
import { newForm, partsIn } from '../src/index.ts'

test('the pages, blocks and questions of a form, in the order in which they are read', () => {
  const parts = partsIn({
    ...newForm('Ayudas'),
    pages: [
      {
        id: 'stay',
        title: 'La estancia',
        blocks: [
          {
            id: 'where',
            questions: [{ id: 'centre', type: 'text', label: 'Centro' }],
          },
        ],
      },
      { id: 'money', title: '', blocks: [{ id: 'costs', title: 'Gastos', questions: [] }] },
    ],
  })
  expect(parts.map(({ id, kind, name, page }) => [id, kind, name, page.id])).toEqual([
    ['stay', 'page', 'La estancia', 'stay'],
    ['where', 'block', '', 'stay'],
    ['centre', 'question', 'Centro', 'stay'],
    ['money', 'page', '', 'money'],
    ['costs', 'block', 'Gastos', 'money'],
  ])
})
