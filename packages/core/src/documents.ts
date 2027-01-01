import { everyPage, type Form } from './form.ts'
import { type FormDocument, largestDocument } from './questions/document.ts'
import { fileProblem } from './questions/file.ts'
import { newId } from './questions/id.ts'
import type { Problem } from './questions/type.ts'

/** Where it is: `path` is like `pages[0].blocks[1].documents[0]`. */
export interface PlacedDocument {
  path: string
  document: FormDocument
}

/** All the documents that a form gives, in order. One that is in two places is twice. */
export const documentsOf = (form: Form): PlacedDocument[] =>
  everyPage(form).flatMap(({ blocks }, p) => {
    const inPage = p < form.pages.length ? `pages[${p}]` : 'team'
    return blocks.flatMap((block, b) => [
      ...placed(`${inPage}.blocks[${b}]`, block),
      ...block.questions.flatMap((question, q) => placed(`${inPage}.blocks[${b}].questions[${q}]`, question)),
    ])
  })

const placed = (path: string, { documents = [] }: { documents?: FormDocument[] }): PlacedDocument[] =>
  documents.map((document, index) => ({ path: `${path}.documents[${index}]`, document }))

/** The content of each document, by its fingerprint, as an address `data:`. The file of a form has them inside. */
export type DocumentContents = Record<string, string>

export const isDocumentData = (value: unknown): value is string =>
  typeof value === 'string' && /^data:[\w.+/-]*;base64,/.test(value)

/** Why a file cannot be one. It can be of any kind that is not a program. */
export const documentProblem = (file: { name: string; size: number }): Problem | undefined =>
  fileProblem({ maxSize: largestDocument }, file)

/** With its name as a title: `modelo_de_solicitud.docx` is «Modelo de solicitud». */
export function newDocument(file: Omit<FormDocument, 'id' | 'title'>): FormDocument {
  const name = file.name
    .replace(/\.[^.]+$/, '')
    .replaceAll(/[_\s]+/g, ' ')
    .trim()
  return { id: newId('d'), title: name.charAt(0).toUpperCase() + name.slice(1), ...file }
}
