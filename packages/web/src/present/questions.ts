import type { QuestionResults, Results } from '@kaduforms/api'
import {
  type Form,
  isToBeShown,
  type Option,
  type Page,
  pointsOf,
  type Question,
  questionsOf,
  rightText,
  withoutKey,
} from '@kaduforms/core'
import { es } from '../words/es.ts'

/** A question of the form, with its number in it. */
export interface Asked {
  /** From 1. */
  number: number
  page: Page
  question: Question
  results: QuestionResults
  /** Which one is right, as it is read. Nothing if it is not of a questionnaire, or if a person decides it. */
  right?: string
}

/** All of them, in the order of the form. The ones that are gone are not asked to anybody in the room. */
export function askedIn(form: Form, { questions }: Pick<Results, 'questions'>): Asked[] {
  const all = form.pages.flatMap((page) => questionsOf([page]).map((question) => ({ page, question })))
  return all.map(({ page, question }, index) => {
    const right = form.quiz && pointsOf(question) > 0 ? rightText(question) : undefined
    return {
      number: index + 1,
      page,
      question,
      results: questions.find(({ id, isGone }) => id === question.id && !isGone) ?? {
        id: question.id,
        label: question.label,
        answered: 0,
      },
      ...(right && { right }),
    }
  })
}

/** An address, a telephone or a file say whose they are, and everybody in the room would read it. What is accepted says nothing. */
export const isShown = ({ question }: Asked): boolean => isToBeShown(question)

/** The one that goes after the one with that number, or before it. Nothing at the end. From 0, the first one. */
export const nextOf = (asked: Asked[], from: number): Asked | undefined =>
  asked.find((each) => each.number > from && isShown(each))
export const previousOf = (asked: Asked[], from: number): Asked | undefined =>
  asked.findLast((each) => each.number < from && isShown(each))

/** With fewer, somebody could guess who has answered what. */
export const few = 5

/** What there is to choose, for while the results are not shown. */
export function choicesOf(question: Question): Option[] {
  if (question.type === 'yes-no')
    return [
      { id: 'yes', label: es.fill.yes },
      { id: 'no', label: es.fill.no },
    ]
  if (question.type === 'matrix') return question.rows
  // They are written in the order that is right.
  if (question.type === 'ranking') return (withoutKey(question) as typeof question).options
  return 'options' in question ? question.options : []
}

const plain = (text: string) => text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase()

/** By its number or by some of its words, as they are written or without accents. */
export function search(asked: Asked[], written: string): Asked[] {
  const text = plain(written.trim())
  if (!text) return asked
  if (/^\d+$/.test(text)) return asked.filter(({ number }) => `${number}`.startsWith(text))
  return asked.filter(({ question }) => plain(question.label).includes(text))
}
