import type { QuestionResults, Results } from '@kforms/api'
import { type Page, type Question, questionsOf } from '@kforms/core'
import { Link, useLoaderData } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { NothingYet } from '../manage/nothing-yet.tsx'
import { Views } from '../manage/views.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { dayRange, duration } from '../when.ts'
import { es } from '../words/es.ts'
import { Tally } from './tally.tsx'

const text = messages.results

/** What all the submissions of a form say together. */
export function ResultsPage() {
  const institution = useInstitution()
  const { title, slug } = useManagedForm()
  const { total, form, questions } = useLoaderData<Results>()
  const gone = questions.filter(({ isGone }) => isGone)
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      {total === 0 ? (
        <NothingYet />
      ) : (
        <>
          <div className="toolbar toolbar--views">
            <h2 className="toolbar__title">{text.count(total)}</h2>
            <Views current="summary" />
            <Facts />
            <Link className="button" to={`/manage/${slug}/present`}>
              <Icon name="present" />
              {messages.present.present}
            </Link>
            <button type="button" className="button" onClick={() => print()}>
              <Icon name="print" />
              {text.print}
            </button>
          </div>
          {form?.pages.map((page) => (
            <PageOfTallies key={page.id} page={page} results={questions} />
          ))}
          {gone.length > 0 && (
            <section className="block block--tallies" aria-labelledby="gone">
              <h3 className="block__title" id="gone">
                {text.goneTitle}
              </h3>
              <p className="block__description">{text.goneDetail}</p>
              <div className="tallies">
                {gone.map((results, index) => {
                  // It can have been answered in several ways, and then its identifier is there several times.
                  const id = `gone-${index}`
                  return <Tally key={id} results={results} question={undefined} labelledBy={id} />
                })}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  )
}

/** Since when they have arrived, and how long they take. */
function Facts() {
  const { first, last, usualSeconds } = useLoaderData<Results>()
  return (
    <p className="toolbar__facts">
      {first && last && <span>{dayRange(new Date(first), new Date(last))}</span>}
      {usualSeconds !== undefined && <span>{text.usual(duration(usualSeconds))}</span>}
    </p>
  )
}

interface PageOfTalliesProps {
  page: Page
  results: QuestionResults[]
}

/** The questions of a page of the form, two by two if there is room. */
function PageOfTallies({ page, results }: PageOfTalliesProps) {
  const questions = questionsOf([page])
  if (questions.length === 0) return null
  const id = `page-${page.id}`
  const resultsOf = (question: Question) => results.find((each) => each.id === question.id && !each.isGone)!
  return (
    <section className="block block--tallies" aria-labelledby={id}>
      <h3 className="block__title" id={id}>
        {page.title.trim() || es.fill.questions}
      </h3>
      <div className="tallies">
        {questions.map((question) => (
          <Tally
            key={question.id}
            results={resultsOf(question)}
            question={question}
            labelledBy={`question-${question.id}`}
          />
        ))}
      </div>
    </section>
  )
}
