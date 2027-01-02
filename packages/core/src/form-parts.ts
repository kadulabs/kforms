import { type Form, type Page } from './form.ts'
import type { Mark } from './questions/format.ts'

/** Something of a form with its own help: a page, a block of it, or a question. */
export interface FormPart {
  id: string
  kind: 'page' | 'block' | 'question'
  /** What it is called. A page and a block can have no title. */
  name: string
  /** The one in which it is, or itself. */
  page: Page
  /** What is always read under it. */
  help?: string | undefined
  /** What is closed until somebody asks for it. */
  moreHelp?: string | undefined
  format: { help?: Mark[]; moreHelp?: Mark[] }
}

interface Described {
  id: string
  description?: string | undefined
  moreHelp?: string | undefined
  format?: { description?: Mark[]; moreHelp?: Mark[] } | undefined
}

const described = ({ id, description, moreHelp, format }: Described) => ({
  id,
  help: description,
  moreHelp,
  format: formatWith(format?.description, format?.moreHelp),
})

const formatWith = (help: Mark[] | undefined, moreHelp: Mark[] | undefined): FormPart['format'] => ({
  ...(help && { help }),
  ...(moreHelp && { moreHelp }),
})

/** All the ones that who answers can see, in their order. */
export const partsIn = ({ pages }: Pick<Form, 'pages'>): FormPart[] =>
  pages.flatMap((page) => [
    { ...described(page), kind: 'page' as const, name: page.title.trim(), page },
    ...page.blocks.flatMap((block) => [
      { ...described(block), kind: 'block' as const, name: block.title?.trim() ?? '', page },
      ...block.questions.map(({ id, label, help, moreHelp, format }) => ({
        id,
        kind: 'question' as const,
        name: label.trim(),
        page,
        help,
        moreHelp,
        format: formatWith(format?.help, format?.moreHelp),
      })),
    ]),
  ])
