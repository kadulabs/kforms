import type { PublicResults, RetiredResults } from '@kaduforms/api'
import { questionsOf, readEmail, scoredIn, wordLanguageOf } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { useLoaderData } from 'react-router'
import { FormFrame, PlainFrame } from '../fill/form-frame.tsx'
import { Contact } from '../fill/form-card.tsx'
import { InsideAnotherWeb, useIsInside } from '../fill/inside.tsx'
import { useInstitution } from '../pages/parts.tsx'
import { endsOf } from '../when.ts'
import { InLanguage, useWords } from '../words/reading-in.tsx'
import { Chart, TallyBox } from './chart.tsx'
import { ReadIn, useReader } from './reader.tsx'
import { RightNote } from './right.tsx'
import { PublicScores } from './scores.tsx'
import { resultWordsIn } from './words/load.ts'

/** Not of the time zone of who reads it: the day is the one of the university. */
const dateOf = (day: string) => new Date(`${day}T12:00:00`)

/** The results of a form, for anybody. They are always in the language in which it was written. */
export function PublicResultsPage() {
  const results = useLoaderData<PublicResults | RetiredResults>()
  if ('isRetired' in results)
    return (
      <InItsLanguage form={results}>
        <Retired form={results} />
      </InItsLanguage>
    )
  return <SeenResults results={results} />
}

export const EmbeddedResultsPage = () => (
  <InsideAnotherWeb>
    <PublicResultsPage />
  </InsideAnotherWeb>
)

type About = Omit<RetiredResults, 'isRetired'>

const InItsLanguage = ({ form, children }: { form: About; children: ReactNode }) => (
  <InLanguage form={form}>
    <ReadIn words={resultWordsIn(wordLanguageOf(form.language))}>{children}</ReadIn>
  </InLanguage>
)

/** `isTrial` is for who is deciding what is published: it has no way out. */
export const SeenResults = ({ results, isTrial }: { results: PublicResults; isTrial?: boolean }) => (
  <InItsLanguage form={results.form}>
    <Results results={results} isTrial={isTrial ?? false} />
  </InItsLanguage>
)

function Results({ results, isTrial }: { results: PublicResults; isTrial: boolean }) {
  const { slug, form, total, firstDay, lastDay, message, questions, quiz } = results
  const { text } = useReader()
  const words = useWords()
  // Only if it is told which one is right.
  const scored = new Set(scoredIn(form).map(({ id }) => id))
  const [start, end] = endsOf(dateOf(firstDay), dateOf(lastDay), words)
  return (
    <PlainFrame
      form={form}
      part={text.page.title}
      apart={`/${slug}/results`}
      isTrial={isTrial}
      footer={<Footer takenAt={results.takenAt} />}
      about={
        <>
          <p className="results__of">
            {text.page.of} <strong>{text.count(total)}</strong>
            {text.page.period(start, end)}
          </p>
          {message && <Message text={message} />}
        </>
      }
    >
      {quiz && <PublicScores quiz={quiz} />}
      {form.pages.map((page) => (
        <section key={page.id} className="block block--tallies" aria-labelledby={`page-${page.id}`}>
          <h2 className="block__title" id={`page-${page.id}`}>
            {page.title.trim() || words.fill.questions}
          </h2>
          <div className="tallies">
            {questionsOf([page]).map((question) => {
              const told = questions.find(({ id }) => id === question.id)
              const labelledBy = `question-${question.id}`
              return (
                told && (
                  <TallyBox
                    key={question.id}
                    label={question.label}
                    question={question}
                    level={3}
                    count={text.count(told.answered)}
                    summary={told.summary}
                    labelledBy={labelledBy}
                  >
                    {scored.has(question.id) && <RightNote question={question} isAlone />}
                    <Chart
                      summary={told.summary}
                      question={question}
                      answered={told.answered}
                      labelledBy={labelledBy}
                      showsRight={scored.has(question.id)}
                    />
                  </TallyBox>
                )
              )
            })}
          </div>
        </section>
      ))}
      <p className="results__note">
        {text.page.why} {form.contact?.trim() && <Ask contact={form.contact} />}
      </p>
    </PlainFrame>
  )
}

/** What who publishes them wants to say, in its paragraphs. */
const Message = ({ text }: { text: string }) => (
  <div className="results__text">
    {text.split(/\n\s*\n/).map((paragraph, index) => (
      // oxlint-disable-next-line react/no-array-index-key -- Its place is what it is.
      <p key={index}>{paragraph}</p>
    ))}
  </div>
)

/** It can be an address of mail, or anything else. */
function Ask({ contact }: { contact: string }) {
  const { text } = useReader()
  return (
    <>
      {text.page.ask} {readEmail(contact) && `${text.page.writeTo} `}
      <Contact contact={contact} />
      {!/[.!?]$/.test(contact.trim()) && '.'}
    </>
  )
}

/** Inside another web, whose they are matters more than what they are made with. */
function Whose() {
  const { text } = useReader()
  const institution = useInstitution()
  const { madeWith } = useWords()
  const [before, after] = text.page.whose
  if (!useIsInside()) return madeWith
  return (
    <>
      {before} <strong>{institution}</strong>
      {after}
    </>
  )
}

function Footer({ takenAt }: { takenAt: string }) {
  const { text } = useReader()
  const { when } = useWords()
  const [start, end = ''] = text.page.publishedOn('\n').split('\n')
  return (
    <p>
      {start}
      <time dateTime={takenAt}>{when.day(new Date(takenAt), true)}</time>
      {end} <Whose />
    </p>
  )
}

/** They were there, and not any more. */
function Retired({ form }: { form: About }) {
  const { text } = useReader()
  const { retired, title } = text.page
  const { contact, ...rest } = form
  return (
    <FormFrame
      form={rest}
      part={title}
      apart={location.pathname.replace('/embed', '')}
      footer={
        <p>
          <Whose />
        </p>
      }
    >
      <div className="block block--fit">
        <div className="message">
          <h2 className="message__title">{retired.title}</h2>
          <p className="message__text">
            {retired.detail}{' '}
            {contact && readEmail(contact) && (
              <>
                {retired.ask} <Contact contact={contact} />.
              </>
            )}
          </p>
        </div>
      </div>
    </FormFrame>
  )
}
