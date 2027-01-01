import type { WrittenLetter } from '@kaduforms/api'
import { dayIn, directionOf, formatLongDay, type LetterPart } from '@kaduforms/core'
import { Fragment, type ReactNode, useMemo } from 'react'
import { TextLines } from '../fill/rich-text.tsx'
import { Identity } from '../pages/parts.tsx'
import { useFoot } from '../paper/foot.ts'
import { usePaperWords } from '../paper/sentence.tsx'
import { InLanguage, useReadingIn, useWords } from '../words/reading-in.tsx'

/** A letter as it is printed, in the language in which it is written. */
export function LetterSheet({ letter, timeZone }: { letter: WrittenLetter; timeZone: string }) {
  const { language, title } = letter
  const form = useMemo(() => ({ language, title }), [language, title])
  return (
    <InLanguage form={form} only={language}>
      <Sheet letter={letter} timeZone={timeZone} />
    </InLanguage>
  )
}

function Sheet({ letter, timeZone }: { letter: WrittenLetter; timeZone: string }) {
  const { title, number, submittedAt, language, parts } = letter
  const { ofPage } = useReadingIn()
  const { letters: text } = useWords().own
  const foot = text.foot(number, formatLongDay(dayIn(timeZone, new Date(submittedAt)), language))
  useFoot(foot, usePaperWords())
  return (
    <main className="sheet letter" lang={ofPage} dir={directionOf(language)}>
      <div className="letter__from identity">
        <Identity />
      </div>
      <h1>{title}</h1>
      <div className="letter__body long-text">{withKeys(parts as LetterPart[], (part) => partOf(part))}</div>
      {/* On paper it is at the foot of each sheet. */}
      <p className="letter__foot">{foot}</p>
    </main>
  )
}

function partOf(part: LetterPart): ReactNode {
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
        {title && <h2>{title}</h2>}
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
