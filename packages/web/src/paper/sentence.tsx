import { type Marked, type Option, type Question, scaleOf, type Stop, wordsOf } from '@kaduforms/core'
import { Fragment } from 'react'
import { OnlyFormulas } from '../pages/answer-parts.tsx'
import { useWords } from '../words/reading-in.tsx'
import type { Words } from '../words/words.ts'
import type { PaperWords } from './words/es.ts'
import { paperWordsIn } from './words/load.ts'

/** What the sheet says by itself, in the language of the form. */
export const usePaperWords = (): PaperWords => paperWordsIn(useWords().language)

/** In place of the text of an option, until the sentence is written: nobody writes these characters. */
const firstPlace = 0xe000
const places = /([\u{e000}-\u{f8ff}])/u

/** A sentence that says some answers. The order of its words is of each language, and an option can have a formula. */
export function Sentence({ marked, write }: { marked: Marked; write: (marked: string) => string }) {
  const words = useWords()
  const { question, answers } = marked
  const isLevel = scaleOf(question) !== undefined
  const names = answers.map(({ id }, index) =>
    isLevel ? id : words.quoted(String.fromCodePoint(firstPlace + index)),
  )
  return write(wordsOf(words.language).or(names))
    .split(places)
    .map((part, index) => (
      // oxlint-disable-next-line react/no-array-index-key -- None of them keeps anything.
      <Fragment key={index}>
        {index % 2 === 0 ? (
          part
        ) : (
          <Answer question={question} id={answers[part.codePointAt(0)! - firstPlace]!.id} words={words} />
        )}
      </Fragment>
    ))
}

function Answer({ question, id, words }: { question: Question; id: string; words: Words }) {
  const { accept } = usePaperWords()
  if (question.type === 'yes-no') return id === 'yes' ? words.fill.yes : words.fill.no
  if (question.type === 'consent') return accept
  const option: Option | undefined =
    'options' in question ? question.options.find((each) => each.id === id) : undefined
  return option && <OnlyFormulas text={option.label} marks={option.format?.label} />
}

/** To go on, in the middle of a sentence. */
export function goOnTo(to: Stop, { goOn }: PaperWords, { fill }: Words): string {
  if (to.kind === 'question') return goOn.question(to.number)
  return to.kind === 'end' ? goOn.end : goOn.page(to.page.title.trim() || fill.questions)
}

/** The same, as a sentence. */
export const alone = (goOn: string) => `${goOn.charAt(0).toLocaleUpperCase()}${goOn.slice(1)}.`
