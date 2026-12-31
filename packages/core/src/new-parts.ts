import { type Block, type Form, type Page, schemaVersion } from './form.ts'
import { type Question, questionTypes, type QuestionTypeName } from './questions/index.ts'
import { newId } from './questions/new-id.ts'

// What is added to a form, as it is before anybody writes anything in it.

export const newForm = (title: string): Form => ({
  schemaVersion,
  language: 'es',
  title,
  pages: [newPage()],
})

export const newPage = (): Page => ({ id: newId('p'), title: '', blocks: [newBlock()] })

export const newBlock = (): Block => ({ id: newId('b'), questions: [] })

export const newQuestion = (type: QuestionTypeName): Question =>
  ({ id: newId('q'), type, label: '', ...questionTypes[type].start?.() }) as Question
