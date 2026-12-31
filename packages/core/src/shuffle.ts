import type { Block, Form } from './form.ts'

/** Whether somebody can see its questions in other order than another person. */
export const isShuffled = ({ pages }: Form): boolean =>
  pages.some(({ blocks }) => blocks.some(({ shuffle }) => shuffle))

/**
 * The form with the questions of some blocks in another order, that is always the same one with the same seed. The fixed ones
 * stay in their place, and none of them leaves its block.
 */
export const shuffled = (form: Form, seed: string): Form => ({
  ...form,
  pages: form.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => (block.shuffle ? shuffledBlock(block, seed) : block)),
  })),
})

function shuffledBlock(block: Block, seed: string): Block {
  const random = randomFrom(`${seed} ${block.id}`)
  const free = block.questions.filter(({ fixed }) => !fixed)
  for (let last = free.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1))
    ;[free[last], free[other]] = [free[other]!, free[last]!]
  }
  const next = free.values()
  return { ...block, questions: block.questions.map((each) => (each.fixed ? each : next.next().value!)) }
}

/** Numbers between 0 and 1 that look as if they were at random. It is not to keep a secret. */
function randomFrom(seed: string): () => number {
  // FNV-1a, to begin somewhere else with each seed, and then mulberry32.
  let state = 0x811c9dc5
  for (const sign of seed) state = Math.imul(state ^ sign.codePointAt(0)!, 0x01000193)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}
