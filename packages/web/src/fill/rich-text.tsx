import { type Mark, type Paragraph, paragraphsOf, type Run, runsOf } from '@kaduforms/core'
import { Fragment, type ReactNode } from 'react'
import { Icon } from '../pages/parts.tsx'
import { useLang } from '../words/reading-in.tsx'
import { Formula } from '../formulas/formula.tsx'

interface Props {
  text: string
  marks?: Mark[] | undefined
}

/** A text of one line, as its marks say. */
export function RichText({ text, marks }: Props) {
  const lang = useLang()(text)
  const runs = <Runs runs={runsOf(text, marks)} />
  return lang ? <span lang={lang}>{runs}</span> : runs
}

interface LongProps extends Props {
  className: string
  id?: string
  /** If it is not one of the texts of the form. */
  lang?: string | undefined
}

/** A long one, that can have lists. */
export function LongText({ text, marks, className, id, lang }: LongProps) {
  const langOf = useLang()
  return (
    <div className={`long-text ${className}`} id={id} lang={lang ?? langOf(text)}>
      {withKeys(paragraphsOf(text, marks), (paragraph) => (
        <TextLines {...paragraph} />
      ))}
    </div>
  )
}

/** Some lines that go together: of text, or of a list. */
export function TextLines({ kind, first, lines }: Paragraph) {
  const Line = kind === 'text' ? 'span' : 'li'
  const content = withKeys(lines, (runs) => (
    <Line>
      <Runs runs={runs} />
    </Line>
  ))
  if (kind === 'text') return <p>{content}</p>
  return kind === 'dots' ? <ul>{content}</ul> : <ol start={first}>{content}</ol>
}

/** All of it is painted again at once, so its place is enough to say which one it is. */
const withKeys = <Each,>(list: Each[], render: (each: Each) => ReactNode) =>
  // oxlint-disable-next-line react/no-array-index-key -- None of them keeps anything.
  list.map((each, index) => <Fragment key={index}>{render(each)}</Fragment>)

/** A link can have parts that look different, and it is still only one. */
const Runs = ({ runs }: { runs: Run[] }) => withKeys(byLink(runs), linked)

function byLink(runs: Run[]): Run[][] {
  const groups: Run[][] = []
  for (const run of runs) {
    const last = groups.at(-1)
    if (last && last[0]!.link === run.link) last.push(run)
    else groups.push([run])
  }
  return groups
}

function linked(runs: Run[]): ReactNode {
  const { link } = runs[0]!
  if (link === undefined)
    return withKeys(withEnds(runs), ([run, end]) =>
      run.math === undefined ? (
        seen(run, run.text)
      ) : (
        <Formula math={run.math} text={run.text} ownLine={run.ownLine} end={end} />
      ),
    )
  if (link.startsWith('mailto:'))
    return (
      <a className="link" href={link} data-address={unsaidAddress(link, runs)}>
        {withKeys(runs, (run) => seen(run, run.text))}
      </a>
    )
  // What has been answered until now stays where it was.
  return (
    <a
      className="link"
      href={link}
      data-address={unsaidAddress(link, runs)}
      target="_blank"
      rel="noopener noreferrer"
    >
      {withKeys(runs, (run) => seen(run, run === runs.at(-1) ? withIcon(run.text) : run.text))}
    </a>
  )
}

/** As a person writes an address. */
export const writtenAddress = (address: string) =>
  address
    .trim()
    .replace(/^(https?:\/\/(www\.)?|mailto:)/, '')
    .replace(/\/$/, '')

/** Where a link goes, if it does not say it. On paper it cannot be pressed, and there it is seen. */
function unsaidAddress(link: string, runs: Run[]): string | undefined {
  const address = writtenAddress(link)
  return writtenAddress(runs.map(({ text }) => text).join('')) === address ? undefined : address
}

/** Each one with the signs that go just after it, if it is a formula. They are taken from the next one. */
function withEnds(runs: Run[]): [Run, string][] {
  const all: [Run, string][] = []
  let taken = 0
  for (const [index, run] of runs.entries()) {
    const text = run.text.slice(taken)
    const next = runs[index + 1]
    const end =
      run.math !== undefined && !run.ownLine && next && next.math === undefined
        ? (/^[.,;:!?…)\]}»”"']+/.exec(next.text)?.[0] ?? '')
        : ''
    taken = end.length
    if (text) all.push([{ ...run, text }, end])
  }
  return all
}

/** With its last letter, so that it is never alone in the next line. */
function withIcon(text: string): ReactNode {
  const last = [...text].at(-1) ?? ''
  return (
    <>
      {text.slice(0, text.length - last.length)}
      <span className="link__end">
        {last}
        <Icon name="open" />
      </span>
    </>
  )
}

function seen({ bold, italic, underline, ink, size }: Run, text: ReactNode): ReactNode {
  let node = text
  const look = [ink && `ink--${ink}`, size && `size--${size}`].filter(Boolean).join(' ')
  if (look) node = <span className={look}>{node}</span>
  if (underline) node = <u>{node}</u>
  if (italic) node = <em>{node}</em>
  if (bold) node = <strong>{node}</strong>
  return node
}
