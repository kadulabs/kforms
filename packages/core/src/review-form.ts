import type { Block, Form } from './form.ts'
import { questionsOf } from './form.ts'
import { pointsOf, scoredIn } from './quiz.ts'
import { typeOf } from './questions/index.ts'
import type { FormLook } from './look.ts'
import { type Mistake, needsAlt, reviewMedia } from './questions/type.ts'
import { reviewBranches } from './review-branches.ts'

/** Everything that does not let anybody answer the form. A form that is published has nothing here. */
export function reviewForm(form: Form): Mistake[] {
  const { title, look, pages } = form
  const mistakes: Mistake[] = [...needsText('title', title), ...reviewLook(look)]
  const isBlank = questionsOf(pages).length === 0
  if (isBlank) mistakes.push({ path: 'pages', code: 'no-questions' })
  else if (form.quiz && scoredIn(form).length === 0) mistakes.push({ path: 'quiz', code: 'no-points' })
  if (form.quiz && form.request) mistakes.push({ path: 'request', code: 'quiz-and-request' })

  if (form.request) mistakes.push(...reviewStates(form))

  for (const [p, page] of pages.entries()) {
    // With only one page, the title of the form is enough.
    if (pages.length > 1) mistakes.push(...needsText(`pages[${p}].title`, page.title))
    // If there are no questions anywhere, it has already been said.
    if (!isBlank && page.blocks.every(isEmpty))
      mistakes.push({ path: `pages[${p}].blocks`, code: 'empty-page' })
    for (const [b, block] of page.blocks.entries()) {
      const inBlock = `pages[${p}].blocks[${b}]`
      mistakes.push(...inside(inBlock, reviewMedia(block)))
      if (block.notice && !block.description?.trim())
        mistakes.push(...needsText(`${inBlock}.title`, block.title ?? ''))
      for (const [q, question] of block.questions.entries()) {
        const path = `${inBlock}.questions[${q}]`
        mistakes.push(...needsText(`${path}.label`, question.label))
        mistakes.push(...inside(path, reviewMedia(question)))
        mistakes.push(...inside(path, typeOf(question).review?.(question) ?? []))
        if (form.quiz && pointsOf(question) > 0 && typeOf(question).scoring?.isPossible?.(question) === false)
          mistakes.push({ path: `${path}.answerKey.right`, code: 'right-not-possible' })
      }
    }
  }
  return [...mistakes, ...reviewBranches(form)]
}

/** With only the title there is no image over it, and then what is missing of it does not matter. */
const reviewLook = ({ cover, banner }: FormLook = {}): Mistake[] =>
  banner && cover !== 'title' && needsAlt(banner) ? [{ path: 'look.banner.alt', code: 'no-image-text' }] : []

/** Who has sent it could not tell two that are called the same. */
function reviewStates({ requestStates = [] }: Form): Mistake[] {
  const labels = requestStates.map(({ label }) => label.trim().toLowerCase())
  return labels.flatMap((label, index): Mistake[] => {
    const path = `requestStates[${index}].label`
    if (label === '') return [{ path, code: 'no-text' }]
    return labels.indexOf(label) < index ? [{ path, code: 'repeated-label' }] : []
  })
}

const isEmpty = ({ questions, description, image, video, notice }: Block) =>
  questions.length === 0 && !description && !image && !video && !notice

const inside = (place: string, mistakes: Mistake[]): Mistake[] =>
  mistakes.map((mistake) => ({ ...mistake, path: `${place}.${mistake.path}` }))

const needsText = (path: string, value: string): Mistake[] =>
  value.trim() === '' ? [{ path, code: 'no-text' }] : []
