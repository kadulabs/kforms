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

export function withNumber(question: Question, number: number): Question {
  const before = `${number}. `
  const { label, format } = question
  return {
    ...question,
    label: `${before}${label}`,
    ...(format?.label && {
      format: {
        ...format,
        label: format.label.map((mark) => ({
          ...mark,
          from: mark.from + before.length,
          to: mark.to + before.length,
        })),
      },
    }),
  }
}
