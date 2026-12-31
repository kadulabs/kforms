import type { Form } from '@kaduforms/core'
import { readFileSync } from 'node:fs'

const file = new URL('../../../examples/seguridad-laboratorio.json', import.meta.url)
const example = JSON.parse(readFileSync(file, 'utf8')) as Form
/** A questionnaire. Without the one that asks for a file, there is only one that a person corrects: `burn`, that is worth 1 point of the 9. */
export const quiz: Form = {
  ...example,
  pages: example.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => ({
      ...block,
      questions: block.questions.filter(({ type }) => type !== 'file'),
    })),
  })),
}
/** They have 2 of the 8 points of the others. */
export const answers = {
  labs: { option: 'a' },
  spill: { option: 'water' },
  wear: [{ option: 'coat' }],
  drink: true,
  sheet: 'La etiqueta',
  acid: 5,
  bins: { glass: 'dirty', gloves: 'dirty', solvent: 'liquid' },
  alarm: ['meet', 'stop', 'gas', 'leave'],
  burn: 'Llamar',
}
