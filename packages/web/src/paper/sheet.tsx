import {
  type Block,
  directionOf,
  type Direction,
  directionsOf,
  type Form,
  type FormDocument,
  neededFor,
  offeredScore,
  type Page,
  questionsOf,
  type Stop,
  stopAfter,
  type Video,
  videoSourceOf,
} from '@kaduforms/core'
import { useLayoutEffect } from 'react'
import { FormCard } from '../fill/form-card.tsx'
import { LongText, writtenAddress } from '../fill/rich-text.tsx'
import { useInstitution } from '../pages/parts.tsx'
import { useLang, useReadingIn, useTranslated, useWords } from '../words/reading-in.tsx'
import { Ask } from './ask.tsx'
import { PaperPicture } from './paper-picture.tsx'
import { alone, goOnTo, Sentence, usePaperWords } from './sentence.tsx'
import type { PaperWords } from './words/es.ts'

/** All the form at once, with room to write in it. */
export function Sheet({ form: whole }: { form: Form }) {
  const institution = useInstitution()
  const { ofPage, language } = useReadingIn()
  const langOf = useLang()
  const text = usePaperWords()
  const form = useTranslated(whole)
  const { title, description, format, pages } = form
  const isRequired = questionsOf(pages).some(({ required }) => required)
  useFoot(isRequired ? `${shortened(title)}   ·   * ${text.required}` : shortened(title), text)
  return (
    <main className="sheet" lang={ofPage} dir={directionOf(language)}>
      <header>
        <p className="sheet__university">{institution}</p>
        <h1 lang={langOf(title)}>{title}</h1>
        {description && <LongText className="sheet__about" text={description} marks={format?.description} />}
        {/* On paper nothing is said of it later. */}
        <FormCard form={form} score={offeredScore(form, 'nothing')} className="sheet__card" />
        <How pages={pages} isRequired={isRequired} />
      </header>
      {pages.map((page) => (
        <SheetPage key={page.id} pages={pages} page={page} />
      ))}
    </main>
  )
}

/** So that it does not go over the number of the sheet. */
const shortened = (title: string) => {
  const letters = [...title.trim()]
  return letters.length > 70 ? `${letters.slice(0, 69).join('').trimEnd()}…` : letters.join('')
}

/** The foot of the sheets is of the styles. There is nowhere else to say what goes in it. */
function useFoot(what: string, { sheet }: PaperWords): void {
  const [before, between, after] = sheet.map((part) => JSON.stringify(part))
  const number = `${before} counter(page) ${between} counter(pages) ${after}`
  useLayoutEffect(() => {
    const { style } = document.documentElement
    style.setProperty('--sheet-foot', JSON.stringify(what))
    style.setProperty('--sheet-number', number)
    return () => {
      style.removeProperty('--sheet-foot')
      style.removeProperty('--sheet-number')
    }
  }, [what, number])
}

/** What each mark means. Only the ones that there are. */
function How({ pages, isRequired }: { pages: Page[]; isRequired: boolean }) {
  const text = usePaperWords()
  const types = new Set(questionsOf(pages).map(({ type }) => type))
  const hasOne = (['choice', 'yes-no', 'rating', 'nps', 'matrix'] as const).some((type) => types.has(type))
  const hasSeveral = types.has('choices')
  if (!hasOne && !hasSeveral && !isRequired) return null
  return (
    <ul className="sheet__how">
      {hasOne && (
        <li>
          <span className="mark" />
          {text.one}
        </li>
      )}
      {hasSeveral && (
        <li>
          <span className="mark mark--box" />
          {text.several}
        </li>
      )}
      {isRequired && (
        <li>
          <b>*</b>
          {text.required}
        </li>
      )}
    </ul>
  )
}

function SheetPage({ pages, page }: { pages: Page[]; page: Page }) {
  const text = usePaperWords()
  const langOf = useLang()
  const title = page.title.trim()
  const needs = neededFor(pages, page.showIf)
  const directions = directionsOf(pages, page)
  return (
    <section className="sheet__page">
      {title && <h2 lang={langOf(title)}>{title}</h2>}
      {needs && (
        <p className="only-if">
          <Sentence {...needs} write={text.partIf} /> <IfNot to={stopAfter(pages, page)} />
        </p>
      )}
      {page.description && (
        <LongText className="sheet__text" text={page.description} marks={page.format?.description} />
      )}
      {page.blocks.map((block) => (
        <SheetBlock key={block.id} pages={pages} block={block} level={title ? 3 : 2} />
      ))}
      {directions.length > 0 && <GoTo directions={directions} />}
    </section>
  )
}

function IfNot({ to }: { to: Stop }) {
  const text = usePaperWords()
  return text.ifNot(goOnTo(to, text, useWords()))
}

/** At the end of a page, when what comes next is not for everybody. */
function GoTo({ directions }: { directions: Direction[] }) {
  const text = usePaperWords()
  const words = useWords()
  return (
    <div className="go-to">
      {directions.map(({ marked, to }) => (
        <p key={to.kind === 'question' ? to.number : to.kind === 'page' ? to.page.id : to.kind}>
          {marked ? (
            <Sentence needed={[marked]} write={(needs) => text.goOnIf(needs, goOnTo(to, text, words))} />
          ) : directions.length > 1 ? (
            <IfNot to={to} />
          ) : (
            alone(goOnTo(to, text, words))
          )}
        </p>
      ))}
    </div>
  )
}

function SheetBlock({ pages, block, level }: { pages: Page[]; block: Block; level: 2 | 3 }) {
  const text = usePaperWords()
  const words = useWords()
  const { notice, questions } = block
  const langOf = useLang()
  const title = block.title?.trim()
  const Heading = level === 2 ? 'h2' : 'h3'
  const needs = neededFor(pages, block.showIf)
  return (
    <section className={`sheet__block${notice ? ' sheet__block--notice' : ''}`}>
      {notice && <p className="sheet__notice">{words.fill.notices[notice]}</p>}
      {title && <Heading lang={langOf(title)}>{title}</Heading>}
      {needs && (
        <p className="only-if">
          <Sentence {...needs} write={questions.length > 0 ? text.partIf : text.readIf} />
        </p>
      )}
      {block.description && (
        <LongText className="sheet__text" text={block.description} marks={block.format?.description} />
      )}
      {block.image && <PaperPicture image={block.image} />}
      {block.video && <PaperVideo video={block.video} />}
      {block.documents && <PaperDocuments documents={block.documents} />}
      {questions.length > 0 && (
        <div className="asks">
          {questions.map((question) => (
            <Ask key={question.id} pages={pages} question={question} level={title ? level + 1 : level} />
          ))}
        </div>
      )}
    </section>
  )
}

/** They are not on paper: which ones there are, and where. */
export function PaperDocuments({ documents }: { documents: FormDocument[] }) {
  const text = usePaperWords()
  const langOf = useLang()
  return (
    <div className="sheet__documents">
      <p>{text.documents}</p>
      <ul>
        {documents.map(({ id, title, name }) => (
          <li key={id} lang={langOf(title)}>
            {title.trim() || name}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** It cannot be on paper: what it is, where it is and what is said in it. */
export function PaperVideo({ video }: { video: Video }) {
  const text = usePaperWords()
  const langOf = useLang()
  const title = video.title.trim()
  const transcript = video.transcript?.trim()
  return (
    <div className="sheet__video">
      <p>
        <b>
          {text.video} <span lang={langOf(title)}>{title}</span>
        </b>
        . {videoSourceOf(video.url) && text.seenAt(writtenAddress(video.url))}
      </p>
      {transcript && (
        <p>
          {text.said} <span lang={langOf(transcript)}>{transcript}</span>
        </p>
      )}
    </div>
  )
}
