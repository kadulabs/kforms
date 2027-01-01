import { type Needed, type Option, type Question, scaleOf, type Stop } from '@kaduforms/core'
import { Fragment } from 'react'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import { needsText } from './needs.ts'
import type { PaperWords } from './words/es.ts'
import { paperWordsIn } from './words/load.ts'

/** What the sheet says by itself, in the language of the form. */
export const usePaperWords = (): PaperWords => paperWordsIn(useWords().language)

/** In place of the text of an option, until the sentence is written: nobody writes these characters. */
const firstPlace = 0xe000
const places = /([\u{e000}-\u{f8ff}])/u

/**
 * A sentence that says what has been answered before. The order of its words is of each language, and an option can have a
 * formula.
 */
export function Sentence({
  needed,
  isAnyEnough = false,
  write,
}: {
  needed: Needed[]
  isAnyEnough?: boolean
  write: (needs: string) => string
}) {
  const words = useWords()
  const text = usePaperWords()
  const options: (Option | undefined)[] = []
  const nameOf = (question: Question, id: string) => {
    if (scaleOf(question) !== undefined) return id
    if (question.type === 'yes-no') return words.quoted(id === 'yes' ? words.fill.yes : words.fill.no)
    if (question.type === 'consent') return words.quoted(text.accept)
    options.push('options' in question ? question.options.find((each) => each.id === id) : undefined)
    return words.quoted(String.fromCodePoint(firstPlace + options.length - 1))
  }
  return write(needsText(needed, isAnyEnough, nameOf, text, words))
    .split(places)
    .map((part, index) => (
      // oxlint-disable-next-line react/no-array-index-key -- None of them keeps anything.
      <Fragment key={index}>
        {index % 2 === 0 ? part : <Name option={options[part.codePointAt(0)! - firstPlace]} />}
      </Fragment>
    ))
}

const Name = ({ option }: { option: Option | undefined }) =>
  option && <OnlyFormulas text={option.label} marks={option.format?.label} />

/** To go on, in the middle of a sentence. */
export function goOnTo(to: Stop, { goOn }: PaperWords, { fill }: Words): string {
  if (to.kind === 'question') return goOn.question(to.number)
  return to.kind === 'end' ? goOn.end : goOn.page(to.page.title.trim() || fill.questions)
}

/** The same, as a sentence. */
export const alone = (goOn: string) => `${goOn.charAt(0).toLocaleUpperCase()}${goOn.slice(1)}.`
