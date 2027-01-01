import type { Block, Page } from '@kaduforms/core'
import { useState } from 'react'
import { spokenBlock } from '../reading/speech.ts'
import { useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'

const idsIn = ({ blocks }: Page) =>
  blocks.flatMap(({ id, questions }) => [id, ...questions.map((each) => each.id)])

/** What has just appeared in a page, because of an answer. It is until it is answered, or until something else appears. */
export function useArrivals(page: Page) {
  const words = useWords()
  const text = words.fill.arrivals
  const here = idsIn(page)
  const [known, setKnown] = useState(here)
  const [arrived, setArrived] = useState<string[]>([])
  if (here.join(' ') !== known.join(' ')) {
    setKnown(here)
    const more = here.filter((id) => !known.includes(id))
    setArrived(more.length > 0 ? more : arrived.filter((id) => here.includes(id)))
  }
  const blocks = page.blocks.filter(({ id }) => arrived.includes(id))
  const questions = page.blocks
    .filter((block) => !blocks.includes(block))
    .flatMap((block) => block.questions.filter(({ id }) => arrived.includes(id)))
  return {
    blocks,
    questions,
    /** For who does not see it. */
    said: [
      ...blocks.map((block) => sayBlock(block, words)),
      ...(questions.length > 0 ? [text.questions(questions.map(({ label }) => label))] : []),
    ].join(' '),
    answered(id: string) {
      const block = page.blocks.find((each) => each.questions.some((question) => question.id === id))
      setArrived(arrived.filter((each) => each !== id && each !== block?.id))
    },
  }
}

/** What only has to be read, or matters, is said whole. */
const sayBlock = (block: Block, words: Words): string => {
  const { notice, questions, title } = block
  const isToRead = notice !== undefined || questions.length === 0
  return [
    ...(isToRead ? [spokenBlock(block, words)] : []),
    ...(questions.length > 0
      ? [words.fill.arrivals.block(isToRead ? undefined : title?.trim(), questions.length)]
      : []),
  ].join(' ')
}
