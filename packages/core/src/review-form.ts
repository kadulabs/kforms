import { type Block, everyPage, type Form, type Page, questionsOf } from './form.ts'
import { dataIn, isSubmissionDatum, type Letter, passagesIn, writeDatum } from './letter.ts'
import { mistakeIn } from './branching.ts'
import { isSame } from './nodes.ts'
import { checksOf } from './questions/branches.ts'
import { pointsOf, scoredIn } from './quiz.ts'
import { type Question, typeOf } from './questions/index.ts'
import type { FormLook } from './look.ts'
import { type Mistake, needsAlt, reviewMedia } from './questions/type.ts'
import { statesToPut } from './request.ts'
import { canBeOfTeam } from './team.ts'
import { reviewBranches } from './review-branches.ts'

/** Everything that does not let anybody answer the form. A form that is published has nothing here. */
export function reviewForm(form: Form): Mistake[] {
  const { title, look, pages, team } = form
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
    mistakes.push(...reviewPage(page, `pages[${p}]`, form.quiz ?? false))
  }
  if (team) {
    if (questionsOf([team]).length === 0) mistakes.push({ path: 'team', code: 'empty-team' })
    mistakes.push(...reviewPage(team, 'team', false))
    for (const [b, { questions }] of team.blocks.entries())
      for (const [q, question] of questions.entries())
        mistakes.push(...inside(`team.blocks[${b}].questions[${q}]`, reviewOfTeam(question, form)))
  }
  return [...mistakes, ...reviewLetters(form), ...reviewBranches(form)]
}

function reviewPage(page: Page, inPage: string, isQuiz: boolean): Mistake[] {
  const mistakes: Mistake[] = []
  for (const [b, block] of page.blocks.entries()) {
    const inBlock = `${inPage}.blocks[${b}]`
    mistakes.push(...inside(inBlock, reviewMedia(block)))
    if (block.notice && !block.description?.trim())
      mistakes.push(...needsText(`${inBlock}.title`, block.title ?? ''))
    for (const [q, question] of block.questions.entries()) {
      const path = `${inBlock}.questions[${q}]`
      mistakes.push(...needsText(`${path}.label`, question.label))
      mistakes.push(...inside(path, reviewMedia(question)))
      mistakes.push(...inside(path, typeOf(question).review?.(question) ?? []))
      if (isQuiz && pointsOf(question) > 0 && typeOf(question).scoring?.isPossible?.(question) === false)
        mistakes.push({ path: `${path}.answerKey.right`, code: 'right-not-possible' })
    }
  }
  return mistakes
}

/** What is only of what the unit fills in. */
function reviewOfTeam({ type, forStates = [] }: Question, form: Form): Mistake[] {
  const states = statesToPut(form).map(({ id }) => id)
  const unknown = form.request && forStates.find((state) => !states.includes(state))
  return [
    ...(canBeOfTeam(type) ? [] : [{ path: 'type', code: 'not-for-team' } as const]),
    ...(unknown ? [{ path: 'forStates', code: 'no-state', detail: unknown } as const] : []),
  ]
}

/** What is written with something that is not there any more would have a hole. */
function reviewLetters(form: Form): Mistake[] {
  const known = new Set(questionsOf(everyPage(form)).map(({ id }) => id))
  const states = statesToPut(form).map(({ id }) => id)
  return (form.letters ?? []).flatMap((letter, index): Mistake[] => {
    const { title, text = '', forStates = [] } = letter
    const gone = dataIn(letter).filter((datum) =>
      'question' in datum ? !known.has(datum.question) : !isSubmissionDatum(datum.submission),
    )
    const unknown = form.request && forStates.find((state) => !states.includes(state))
    return inside(`letters[${index}]`, [
      ...needsText('title', title),
      ...(text.trim() === '' ? [{ path: 'text', code: 'empty-letter' } as const] : []),
      ...gone.map((datum) => ({ path: 'text', code: 'unknown-datum', detail: writeDatum(datum) }) as const),
      ...(unknown ? [{ path: 'forStates', code: 'no-state', detail: unknown } as const] : []),
      ...reviewPassages(form, letter),
    ])
  })
}

/**
 * The ones that the text has. In each language they have to be the same ones: if not, somebody would read what is not for them.
 */
function reviewPassages(form: Form, { id, format, passages = [], onlyTeam }: Letter): Mistake[] {
  const questions = new Map(questionsOf(everyPage(form)).map((question) => [question.id, question]))
  const inText = passagesIn(format?.text)
  const known = new Map(passages.map((passage, index) => [passage.id, { ...passage, index }]))
  const mistakes = inText.flatMap((passage): Mistake[] => {
    const { showIf, index } = known.get(passage) ?? {}
    if (!showIf) return [{ path: 'text', code: 'no-passage', detail: passage }]
    const checks = checksOf(showIf)
    const wrong = checks.length === 0 ? [{ code: 'no-answers' as const }] : []
    const path = `passages[${index}].showIf`
    return [
      ...wrong,
      ...checks.flatMap((check) => {
        const question = questions.get(check.question)
        if (!question) return [{ code: 'no-source' as const, detail: check.question }]
        return mistakeIn(check, question) ?? []
      }),
    ].map((mistake) => ({ path, ...mistake }))
  })
  if (onlyTeam) return mistakes
  const others = Object.entries(form.translations ?? {}).filter(([, { offered, texts }]) => {
    const translated = texts[`letters.${id}.text`]
    return offered && translated && !isSame(passagesIn(translated.format).toSorted(), inText.toSorted())
  })
  return [
    ...mistakes,
    ...others.map(([language]) => ({ path: 'text', code: 'other-passages', detail: language }) as const),
  ]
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

const isEmpty = ({ questions, description, image, video, documents, notice }: Block) =>
  questions.length === 0 && !description && !image && !video && !documents?.length && !notice

const inside = (place: string, mistakes: Mistake[]): Mistake[] =>
  mistakes.map((mistake) => ({ ...mistake, path: `${place}.${mistake.path}` }))

const needsText = (path: string, value: string): Mistake[] =>
  value.trim() === '' ? [{ path, code: 'no-text' }] : []
