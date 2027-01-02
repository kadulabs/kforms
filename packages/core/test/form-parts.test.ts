import { expect, test } from 'vitest'
import { newForm, partsIn } from '../src/index.ts'

const bold = [{ from: 0, to: 2, bold: true as const }]

test('the pages, blocks and questions of a form, in the order in which they are read', () => {
  const parts = partsIn({
    ...newForm('Ayudas'),
    pages: [
      {
        id: 'stay',
        title: 'La estancia',
        description: 'Lo que hace falta.',
        moreHelp: 'Las dos partes juntas.',
        blocks: [
          {
            id: 'where',
            questions: [
              { id: 'centre', type: 'text', label: 'Centro', help: 'El oficial.', format: { help: bold } },
            ],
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
  expect(parts[0]).toMatchObject({ help: 'Lo que hace falta.', moreHelp: 'Las dos partes juntas.' })
  expect(parts[2]).toMatchObject({ help: 'El oficial.', format: { help: bold } })
})
