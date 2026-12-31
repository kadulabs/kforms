import type { WrittenAnswers } from '@kaduforms/api'
import { useEffect, useState } from 'react'
import { getWrittenAgain } from '../api.ts'
import { messages } from '../messages.ts'
import { useKeys } from './keys.ts'
import { MoreButton } from './more.tsx'

const text = messages.present

/** How many fit, with the size that is read from the back of the room. */
const together = 4

interface Read {
  answers: WrittenAnswers['answers']
  /** How many there were when the first ones were asked for. */
  total: number
  /** How many times they have been asked for. The server gives some each time. */
  pages: number
}
const nothing: Read = { answers: [], total: 0, pages: 0 }

async function readMore(slug: string, question: string, { answers, total, pages }: Read): Promise<Read> {
  const found = await getWrittenAgain(slug, question, pages + 1)
  // If others have arrived since the page before, some of that page are also in this one.
  const numbers = new Set(answers.map(({ number }) => number))
  return {
    answers: [...answers, ...found.answers.filter(({ number }) => !numbers.has(number))],
    total: pages === 0 ? found.total : total,
    pages: pages + 1,
  }
}

interface Props {
  slug: string
  question: string
  /** How many there are now. */
  now: number
  labelledBy: string
}

/** What people have written, a few each time. The ones that arrive meanwhile do not move what the room is reading. */
export function Written({ slug, question, now, labelledBy }: Props) {
  const [read, setRead] = useState(nothing)
  const [first, setFirst] = useState(0)
  const [hasFailed, setHasFailed] = useState(false)
  const { answers, total } = read

  const goOn = async (from: Read) => {
    try {
      setRead(await readMore(slug, question, from))
      setHasFailed(false)
      return true
    } catch {
      setHasFailed(true)
      return false
    }
  }
  const readLatest = async () => {
    if (await goOn(nothing)) setFirst(0)
  }
  useEffect(() => {
    let isOver = false
    readMore(slug, question, nothing).then(
      (found) => isOver || setRead(found),
      () => isOver || setHasFailed(true),
    )
    return () => {
      isOver = true
    }
  }, [slug, question])

  const next = first + together
  const goBefore = async () => {
    if (next < answers.length || (await goOn(read))) setFirst(next)
  }
  const before = next < total ? () => void goBefore() : undefined
  const after = first > 0 ? () => setFirst(Math.max(0, first - together)) : undefined
  useKeys({ ArrowDown: before, ArrowUp: after })
  const seen = answers.slice(first, next)

  return (
    <div className="show__written">
      <ol className="show__quotes" aria-labelledby={labelledBy}>
        {seen.map(({ number, text: written }) => (
          <li key={number}>
            <span>{written}</span>
          </li>
        ))}
      </ol>
      <div className="show__more">
        <p role="status">
          {hasFailed
            ? text.failed
            : seen.length > 0 &&
              (first === 0 ? text.latest(seen.length) : text.range(first + 1, first + seen.length, total))}
        </p>
        {hasFailed && (
          <button type="button" className="show__control" onClick={() => void readLatest()}>
            {text.retry}
          </button>
        )}
        {after && (
          <MoreButton shortcut="ArrowUp" onPress={after}>
            {text.after}
          </MoreButton>
        )}
        {before && (
          <MoreButton shortcut="ArrowDown" onPress={before}>
            {text.before}
          </MoreButton>
        )}
        {total > 0 && now > total && (
          <button type="button" className="show__control" onClick={() => void readLatest()}>
            {text.arrived(now - total)}
          </button>
        )}
      </div>
    </div>
  )
}
