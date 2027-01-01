import { formatAmount, type Needed, type Question, wordsOf } from '@kaduforms/core'
import type { Words } from '../words/words.ts'
import { dateOf } from './instructions.ts'
import type { PaperWords } from './words/es.ts'

/** What has to be true, to go in the middle of a sentence: «en la 3 has marcado «Sí» y en la 5 has puesto 20 o más». */
export function needsText(
  needed: Needed[],
  isAnyEnough: boolean,
  /** How an answer of a question is said. */
  nameOf: (question: Question, id: string) => string,
  { needs }: PaperWords,
  words: Words,
): string {
  const { or, and } = wordsOf(words.language)
  const said = needed.map(({ question, number, answers, answered, ...limits }) => {
    if (answers) return needs.marked(number, or(answers.map(({ id }) => nameOf(question, id))))
    if (answered === undefined) return needs.written(number, limitsText(question, limits, needs, words))
    return answered ? needs.answered(number) : needs.blank(number)
  })
  return (isAnyEnough ? or : and)(said)
}

/** Such as «20 o más». */
function limitsText(
  question: Question,
  { min, max }: Pick<Needed, 'min' | 'max'>,
  needs: PaperWords['needs'],
  { language, when }: Words,
): string {
  const kind = question.type === 'date' || question.type === 'time' ? question.type : 'number'
  const say = (limit: number | string) =>
    kind === 'date'
      ? when.day(dateOf(`${limit}`), true)
      : kind === 'time'
        ? `${limit}`
        : formatAmount(limit, question.type === 'number' ? question.unit : undefined, language)
  if (min === undefined) return needs[kind].atMost(say(max!))
  if (max === undefined) return needs[kind].atLeast(say(min))
  return min === max ? say(min) : needs[kind].between(say(min), say(max))
}
