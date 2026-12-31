import { type Form, questionsOf } from './form.ts'
import type { Question } from './questions/index.ts'

// The numbers are only to be seen. They are never kept: they change when a question is moved.

/** What goes before each question, if the form asks for it. */
export function withNumbers(form: Form): Form {
  if (!form.numbered) return form
  const questions = questionsOf(form.pages)
  return {
    ...form,
    pages: form.pages.map((page) => ({
      ...page,
      blocks: page.blocks.map((block) => ({
        ...block,
        questions: block.questions.map((question) => withNumber(question, questions.indexOf(question) + 1)),
      })),
    })),
  }
}

export const withNumber = (question: Question, number: number): Question => ({
  ...question,
  label: `${number}. ${question.label}`,
})
