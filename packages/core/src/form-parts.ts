import type { Form, Page } from './form.ts'

/** Something of a form with its own help: a page, a block of it, or a question. */
export interface FormPart {
  id: string
  kind: 'page' | 'block' | 'question'
  /** What it is called. A page and a block can have no title. */
  name: string
  /** The one in which it is, or itself. */
  page: Page
  /** What is under it is not a help: it is the text that is accepted. */
  isToAccept?: true
}

/** All the ones that who answers can see, in their order. */
export const partsIn = ({ pages }: Pick<Form, 'pages'>): FormPart[] =>
  pages.flatMap((page) => [
    { id: page.id, kind: 'page' as const, name: page.title.trim(), page },
    ...page.blocks.flatMap(({ id, title, questions }) => [
      { id, kind: 'block' as const, name: title?.trim() ?? '', page },
      ...questions.map((question) => ({
        id: question.id,
        kind: 'question' as const,
        name: question.label.trim(),
        page,
        ...(question.type === 'consent' && { isToAccept: true as const }),
      })),
    ]),
  ])
