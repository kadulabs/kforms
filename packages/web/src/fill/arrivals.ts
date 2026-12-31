import type { Page } from '@kaduforms/core'
import { useState } from 'react'
import { useWords } from '../words/reading-in.tsx'

const idsIn = ({ blocks }: Page) =>
  blocks.flatMap(({ id, questions }) => [id, ...questions.map((each) => each.id)])

/** What has just appeared in a page, because of an answer. It is until it is answered, or until something else appears. */
export function useArrivals(page: Page) {
  const text = useWords().fill.arrivals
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
      ...blocks.map((block) => text.block(block.title?.trim(), block.questions.length)),
      ...(questions.length > 0 ? [text.questions(questions.map(({ label }) => label))] : []),
    ].join(' '),
    answered(id: string) {
      const block = page.blocks.find((each) => each.questions.some((question) => question.id === id))
      setArrived(arrived.filter((each) => each !== id && each !== block?.id))
    },
  }
}
