import type { Block, Form, Page } from './form.ts'
import type { Question } from './questions/index.ts'
import { newId } from './questions/new-id.ts'

// How a form is changed. Each function returns another one, and the one that there was stays as it is: to undo is to go back
// to it.

/** What a form is made of. Each one is in a list, and its identifier says which one it is. */
export type Part = Page | Block | Question

/** Where something is, and between how many. */
export type Found = { index: number; total: number; page: Page } & (
  | { kind: 'page'; part: Page }
  | { kind: 'block'; part: Block; block: Block }
  | { kind: 'question'; part: Question; block: Block }
)

export function findPart({ pages }: Form, id: string): Found | undefined {
  const inList = <Each extends Part>(list: Each[]) => {
    const index = list.findIndex((each) => each.id === id)
    return index < 0 ? undefined : { part: list[index]!, index, total: list.length }
  }
  const found = inList(pages)
  if (found) return { kind: 'page', page: found.part, ...found }
  for (const page of pages) {
    const block = inList(page.blocks)
    if (block) return { kind: 'block', page, block: block.part, ...block }
    for (const each of page.blocks) {
      const question = inList(each.questions)
      if (question) return { kind: 'question', page, block: each, ...question }
    }
  }
  return undefined
}

/** `undefined` takes a property away: in a document, not to have it is not to say anything. */
type Changes<Each> = Each extends unknown
  ? { [Name in Exclude<keyof Each, 'id'>]?: Each[Name] | undefined }
  : never
export type PartChanges = Changes<Part>
export type FormChanges = Omit<Changes<Form>, 'schemaVersion' | 'pages'>

export const changeForm = (form: Form, changes: FormChanges): Form => withChanges(form, changes)

export const change = (form: Form, id: string, changes: PartChanges): Form =>
  inItsList(form, id, (list, index) => list.with(index, withChanges(list[index]!, changes)))

const withChanges = <Each extends object>(each: Each, changes: object): Each =>
  Object.fromEntries(
    Object.entries({ ...each, ...changes }).filter(([, value]) => value !== undefined),
  ) as Each

/** A page after a page, a block after a block, or a question after a question. */
export const addAfter = (form: Form, id: string, part: Part): Form =>
  inItsList(form, id, (list, index) => list.toSpliced(index + 1, 0, part))

/** At the end: a block of a page, or a question of a block. */
export const addInside = (form: Form, id: string, part: Block | Question): Form =>
  inItsList(form, id, (list, index) => {
    const outer = list[index]!
    if ('blocks' in outer) return list.with(index, { ...outer, blocks: [...outer.blocks, part as Block] })
    if ('questions' in outer)
      return list.with(index, { ...outer, questions: [...outer.questions, part as Question] })
    return list
  })

/** The copy goes after it. */
export const duplicate = (form: Form, id: string): Form =>
  inItsList(form, id, (list, index) => list.toSpliced(index + 1, 0, copyOf(list[index]!)))

/** What it has inside too. The identifiers of the options only have to be different in their question. */
function copyOf<Each extends Part>(part: Each): Each
function copyOf(part: Part): Part {
  if ('blocks' in part) return { ...part, id: newId('p'), blocks: part.blocks.map(copyOf) }
  if ('questions' in part) return { ...part, id: newId('b'), questions: part.questions.map(copyOf) }
  return { ...part, id: newId('q') }
}

/** One place before or after, in the same list. */
export const move = (form: Form, id: string, by: -1 | 1): Form =>
  inItsList(form, id, (list, index) => {
    const other = list[index + by]
    return other ? list.with(index + by, list[index]!).with(index, other) : list
  })

/** To the end of another page, or of another block. */
export function moveInside(form: Form, id: string, into: string): Form {
  const found = findPart(form, id)
  return !found || found.kind === 'page' ? form : addInside(remove(form, id), into, found.part)
}

/** There is always a page. */
export const remove = (form: Form, id: string): Form =>
  form.pages.length === 1 && form.pages[0]!.id === id
    ? form
    : inItsList(form, id, (list, index) => list.toSpliced(index, 1))

/** Change the list where something is: the pages, the blocks of a page or the questions of a block. */
function inItsList(form: Form, id: string, next: (list: Part[], index: number) => Part[]): Form {
  const changed = <Each extends Part>(list: Each[]): Each[] | undefined => {
    const index = list.findIndex((each) => each.id === id)
    return index < 0 ? undefined : (next(list, index) as Each[])
  }
  const inPage = (page: Page): Page => ({
    ...page,
    blocks:
      changed(page.blocks) ??
      page.blocks.map((block) => ({ ...block, questions: changed(block.questions) ?? block.questions })),
  })
  return { ...form, pages: changed(form.pages) ?? form.pages.map(inPage) }
}
