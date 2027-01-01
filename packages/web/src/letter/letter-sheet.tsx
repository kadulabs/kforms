import type { WrittenLetter } from '@kaduforms/api'
import { dayIn, directionOf, formatLongDay, type LetterPart } from '@kaduforms/core'
import { Fragment, type ReactNode, useMemo } from 'react'
import { TextLines } from '../fill/rich-text.tsx'
import { Identity } from '../pages/parts.tsx'
import { useFoot } from '../paper/foot.ts'
import { usePaperWords } from '../paper/sentence.tsx'
import { InLanguage, useReadingIn, useWords } from '../words/reading-in.tsx'

interface Props {
  letter: WrittenLetter
  timeZone: string
  /** It is not all that there is in its page, as in the editor. */
  isInside?: boolean
}

/** A letter as it is printed, in the language in which it is written. */
export function LetterSheet({ letter, timeZone, isInside = false }: Props) {
  const { language, title } = letter
  const form = useMemo(() => ({ language, title }), [language, title])
  const Sheet = isInside ? Inside : Alone
  return (
    <InLanguage form={form} only={language}>
      <Sheet letter={letter} timeZone={timeZone} />
    </InLanguage>
  )
}

function useFootOf({ number, submittedAt, language, isReceived }: WrittenLetter, timeZone: string): string {
  const { letters: text } = useWords().own
  const say = isReceived ? text.footReceived : text.foot
  return say(number, formatLongDay(dayIn(timeZone, new Date(submittedAt)), language))
}

function Alone({ letter, timeZone }: Props) {
  const foot = useFootOf(letter, timeZone)
  useFoot(foot, usePaperWords())
  return (
    <main className="sheet letter" {...useItsLanguage(letter)}>
      <Written letter={letter} foot={foot} headings={['h1', 'h2']} />
    </main>
  )
}
const Inside = ({ letter, timeZone }: Props) => (
  <article className="sheet letter" {...useItsLanguage(letter)}>
    <Written letter={letter} foot={useFootOf(letter, timeZone)} headings={['h3', 'h4']} />
  </article>
)
const useItsLanguage = ({ language }: WrittenLetter) => ({
  lang: useReadingIn().ofPage,
  dir: directionOf(language),
})

type Heading = 'h1' | 'h2' | 'h3' | 'h4'
interface WrittenProps {
  letter: WrittenLetter
  foot: string
  /** The one of its title, and the one of each part of the answers. */
  headings: [Heading, Heading]
}

const Written = ({ letter: { title, parts }, foot, headings: [Title, Part] }: WrittenProps) => (
  <>
    <div className="letter__from identity">
      <Identity />
    </div>
    <Title className="letter__title">{title}</Title>
    <div className="letter__body long-text">
      {withKeys(parts as LetterPart[], (part) => partOf(part, Part))}
    </div>
    {/* On paper it is at the foot of each sheet. */}
    <p className="letter__foot">{foot}</p>
  </>
)

function partOf(part: LetterPart, Heading: Heading): ReactNode {
  if (part.kind === 'table')
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- In a narrow window, a wide one is moved with the arrows.
      <div className="letter__wide" role="group" aria-label={part.label} tabIndex={0}>
        <table className="letter__table">
          <thead>
            <tr>
              {withKeys(part.columns, ({ label, isNumber }) => (
                <th scope="col" className={isNumber ? 'letter__number' : undefined}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {withKeys(part.rows, (row) => (
              <tr>
                {withKeys(row, (cell, index) => (
                  <td className={part.columns[index]?.isNumber ? 'letter__number' : undefined}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  if (part.kind === 'answers')
    return withKeys(part.parts, ({ title, answers }) => (
      <section className="letter__answers">
        {title && <Heading>{title}</Heading>}
        <dl>
          {withKeys(answers, ({ label, lines }) => (
            <div>
              <dt>{label}</dt>
              {withKeys(lines, (line) => (
                <dd>{line}</dd>
              ))}
            </div>
          ))}
        </dl>
      </section>
    ))
  return <TextLines {...part} />
}

/** All of it is painted again at once, so its place is enough to say which one it is. */
const withKeys = <Each,>(list: Each[], render: (each: Each, index: number) => ReactNode) =>
  // oxlint-disable-next-line react/no-array-index-key -- None of them keeps anything.
  list.map((each, index) => <Fragment key={index}>{render(each, index)}</Fragment>)
