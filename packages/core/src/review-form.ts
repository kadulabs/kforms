import type { Block, Form } from './form.ts'
import { questionsOf } from './form.ts'
import { typeOf } from './questions/index.ts'
import { type Mistake, reviewMedia } from './questions/type.ts'
import { reviewBranches } from './review-branches.ts'

/** Everything that does not let anybody answer the form. A form that is published has nothing here. */
export function reviewForm(form: Form): Mistake[] {
  const { title, pages } = form
  const mistakes: Mistake[] = needsText('title', title)
  const isBlank = questionsOf(pages).length === 0
  if (isBlank) mistakes.push({ path: 'pages', code: 'no-questions' })

  for (const [p, page] of pages.entries()) {
    // With only one page, the title of the form is enough.
    if (pages.length > 1) mistakes.push(...needsText(`pages[${p}].title`, page.title))
    // If there are no questions anywhere, it has already been said.
    if (!isBlank && page.blocks.every(isEmpty))
      mistakes.push({ path: `pages[${p}].blocks`, code: 'empty-page' })
    for (const [b, block] of page.blocks.entries()) {
      const inBlock = `pages[${p}].blocks[${b}]`
      mistakes.push(...inside(inBlock, reviewMedia(block)))
      for (const [q, question] of block.questions.entries()) {
        const path = `${inBlock}.questions[${q}]`
        mistakes.push(...needsText(`${path}.label`, question.label))
        mistakes.push(...inside(path, reviewMedia(question)))
        mistakes.push(...inside(path, typeOf(question).review?.(question) ?? []))
      }
    }
  }
  return [...mistakes, ...reviewBranches(form)]
}

const isEmpty = ({ questions, description, image, video }: Block) =>
  questions.length === 0 && !description && !image && !video

const inside = (place: string, mistakes: Mistake[]): Mistake[] =>
  mistakes.map((mistake) => ({ ...mistake, path: `${place}.${mistake.path}` }))

const needsText = (path: string, value: string): Mistake[] =>
  value.trim() === '' ? [{ path, code: 'no-text' }] : []
