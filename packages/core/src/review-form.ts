import type { Form } from './form.ts'
import { questionsOf } from './form.ts'
import { typeOf } from './questions/index.ts'
import type { Mistake } from './questions/type.ts'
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
    if (!isBlank && page.blocks.every(({ questions, description }) => questions.length === 0 && !description))
      mistakes.push({ path: `pages[${p}].blocks`, code: 'empty-page' })
    for (const [b, block] of page.blocks.entries())
      for (const [q, question] of block.questions.entries()) {
        const path = `pages[${p}].blocks[${b}].questions[${q}]`
        mistakes.push(...needsText(`${path}.label`, question.label))
        for (const mistake of typeOf(question).review?.(question) ?? [])
          mistakes.push({ ...mistake, path: `${path}.${mistake.path}` })
      }
  }
  return [...mistakes, ...reviewBranches(form)]
}

const needsText = (path: string, value: string): Mistake[] =>
  value.trim() === '' ? [{ path, code: 'no-text' }] : []
