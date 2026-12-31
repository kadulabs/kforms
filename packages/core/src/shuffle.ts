import type { Block, Form } from './form.ts'
import type { Question } from './questions/index.ts'
import { type Option, placeAtTheEnd } from './questions/options.ts'

/** Whether somebody can see its questions or their options in other order than another person. */
export const isShuffled = ({ pages }: Form): boolean =>
  pages.some(({ blocks }) =>
    blocks.some(({ shuffle, questions }) => shuffle || questions.some(hasShuffledOptions)),
  )
const hasShuffledOptions = (question: Question) =>
  'shuffleOptions' in question && question.shuffleOptions === true

/**
 * The form with the questions of some blocks, and the options of some questions, in another order, that is always the same one
 * with the same seed. The fixed ones stay in their place, and none of them leaves its block.
 */
export const shuffled = (form: Form, seed: string): Form => ({
  ...form,
  pages: form.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => shuffledBlock(block, seed)),
  })),
})

function shuffledBlock(block: Block, seed: string): Block {
  const questions = block.questions.map((question) => shuffledQuestion(question, seed))
  return {
    ...block,
    questions: block.shuffle ? inOrder(questions, ({ fixed }) => fixed, `${seed} ${block.id}`) : questions,
  }
}

function shuffledQuestion(question: Question, seed: string): Question {
  if (!('shuffleOptions' in question) || !question.shuffleOptions) return question
  const { id } = question
  const options: Option[] = question.options
  return { ...question, options: inOrder(options, (option) => placeAtTheEnd(option) > 0, `${seed} ${id}`) }
}

/** In an order that says nothing of the one that they had: it only depends on which ones there are. */
export const mixed = <Each extends { id: string }>(all: Each[]): Each[] =>
  all
    .map((each) => ({ each, place: randomFrom(each.id)() }))
    .toSorted((one, other) => one.place - other.place)
    .map(({ each }) => each)

function inOrder<Each>(all: Each[], isFixed: (each: Each) => boolean | undefined, seed: string): Each[] {
  const random = randomFrom(seed)
  const free = all.filter((each) => !isFixed(each))
  for (let last = free.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1))
    ;[free[last], free[other]] = [free[other]!, free[last]!]
  }
  const next = free.values()
  return all.map((each) => (isFixed(each) ? each : next.next().value!))
}

/** Numbers between 0 and 1 that look as if they were at random. It is not to keep a secret. */
function randomFrom(seed: string): () => number {
  // FNV-1a, to begin somewhere else with each seed, and then mulberry32.
  let state = 0x811c9dc5
  for (const sign of seed) state = Math.imul(state ^ sign.codePointAt(0)!, 0x01000193)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let next = Math.imul(state ^ (state >>> 15), 1 | state)
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next
    return ((next ^ (next >>> 14)) >>> 0) / 2 ** 32
  }
}
