import {
  canEdit,
  type PublicResultsState,
  type QuestionResults,
  type Results,
  seesSubmissions,
} from '@kaduforms/api'
import { enoughToPublish, type Page, type Question, questionsOf, scoredIn } from '@kaduforms/core'
import { Link, useLoaderData } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { NothingYet } from '../manage/nothing-yet.tsx'
import { NoticeLine, useNotice } from '../manage/notice-line.tsx'
import { Views } from '../manage/views.tsx'
import { WhatIsSeen } from '../manage/what-is-seen.tsx'
import { messages } from '../messages.ts'
import { Icon, useInstitution } from '../pages/parts.tsx'
import { dayRange, duration } from '../when.ts'
import { es } from '../words/es.ts'
import { ArrangedSummary } from './arranged.tsx'
import { ComparedBy, ScoresOfGroups } from './compared.tsx'
import { useFilter, writeFilter } from './filter.ts'
import { Narrow } from './narrow.tsx'
import { Arrivals, RequestProgress } from './progress.tsx'
import { PublishedResults, PublishResults } from './published.tsx'
import { Scores } from './scores.tsx'
import { Tally } from './tally.tsx'

const text = messages.results

export interface OpenedResults {
  results: Results
  /** Of the ones that anybody can read. Nothing if they have never been published. */
  state?: PublicResultsState
}

/** What all the submissions of a form say together. */
export function ResultsPage() {
  const institution = useInstitution()
  const { title, slug, role, isDelivered } = useManagedForm()
  const mayPublish = canEdit(role)
  const { results, state } = useLoaderData<OpenedResults>()
  const { total, all, isTooFew, form, by, questions, layout, quiz, progress } = results
  const { filter } = useFilter()
  const isArranged = layout !== undefined && !filter.isWhole
  const isNarrowed = all !== undefined
  /** To show them to others as if that were what is seen here would deceive. */
  const isAsItIs = !isNarrowed && by === undefined
  const [notice, setNotice] = useNotice()
  const isPublished = state !== undefined && !state.isRetired
  const isEnough = total >= enoughToPublish
  const scored = new Set(form && scoredIn(form).map(({ id }) => id))
  const gone = questions.filter(({ isGone }) => isGone)
  return (
    <main className="page page--list">
      <title>{`${text.title} · ${title} · ${institution}`}</title>
      {(all ?? total) === 0 ? (
        <>
          <NoticeLine notice={notice} say={setNotice} />
          <NothingYet />
          {/* They have been removed, but not what was published of them. */}
          {isPublished && <PublishedResults state={state} say={setNotice} />}
        </>
      ) : (
        <>
          <div className="toolbar toolbar--views">
            <h2 className="toolbar__title" aria-live="polite">
              {messages.submissions.count(total, all ?? total, isNarrowed)}
            </h2>
            <Views current="summary" />
            <Facts />
            {role !== 'partial' && seesSubmissions(role) && isAsItIs && (
              <Link className="button" to={`/manage/${slug}/present`}>
                <Icon name="present" />
                {messages.present.present}
              </Link>
            )}
            {mayPublish && !isPublished && isAsItIs && <PublishResults isEnough={isEnough} />}
            <button type="button" className="button" onClick={() => print()}>
              <Icon name="print" />
              {text.print}
            </button>
            {mayPublish && form && (
              <Link className="button" to={`/manage/${slug}/results/arrange`}>
                <Icon name="list" />
                {text.layout.arrange}
              </Link>
            )}
          </div>
          {mayPublish && !isPublished && !isEnough && isAsItIs && (
            <p className="page__text" id="few">
              {messages.publicResults.few}
            </p>
          )}
          <NoticeLine notice={notice} say={setNotice} />
          <WhatIsSeen />
          {isPublished && <PublishedResults state={state} say={setNotice} />}
          {form && (all ?? total) > 1 && (
            <Narrow
              form={form}
              results={questions}
              count={all === undefined ? undefined : messages.submissions.count(total, all, true)}
            />
          )}
          {isArranged && (
            <>
              {quiz && quiz.pending > 0 && <Pending pending={quiz.pending} />}
              <ArrangedSummary results={results} layout={layout} />
              <p className="list-note arranging__other">
                {text.layout.onlyChosen}{' '}
                <Link to={writeFilter({ ...filter, isWhole: true }) || '?'}>{text.layout.seeAll}</Link>
              </p>
            </>
          )}
          {layout && !isArranged && (
            <p className="list-note arranging__other">
              <Link to={writeFilter({ ...filter, isWhole: false }) || '?'}>{text.layout.seeChosen}</Link>
            </p>
          )}
          {!isArranged && (
            <ComparedBy value={form && questionsOf(form.pages).find(({ id }) => id === by)}>
              {progress?.requests && (
                <RequestProgress progress={{ ...progress, requests: progress.requests }} />
              )}
              {quiz && quiz.pending > 0 && <Pending pending={quiz.pending} />}
              {quiz && (
                <Scores quiz={quiz}>
                  {quiz.scores && quiz.compared && (
                    <ScoresOfGroups
                      scores={quiz.scores}
                      compared={quiz.compared}
                      labelledBy="scores-of-groups"
                    />
                  )}
                </Scores>
              )}
              {isTooFew ? (
                <p className="page__text">{text.tooFew}</p>
              ) : (
                form?.pages.map((page) => (
                  <PageOfTallies key={page.id} page={page} results={questions} scored={scored} />
                ))
              )}
            </ComparedBy>
          )}
          {!isArranged && gone.length > 0 && (
            <section className="block block--tallies" aria-labelledby="gone">
              <h3 className="block__title" id="gone">
                {text.goneTitle}
              </h3>
              <p className="block__description">{text.goneDetail}</p>
              <div className="tallies">
                {gone.map((each, index) => {
                  // It can have been answered in several ways, and then its identifier is there several times.
                  const id = `gone-${index}`
                  return <Tally key={id} results={each} question={undefined} labelledBy={id} />
                })}
              </div>
            </section>
          )}
          {/* What the unit gives to each person does not arrive. */}
          {!isArranged && progress && !progress.requests && !isDelivered && (
            <Arrivals arrivals={progress.arrivals} total={total} />
          )}
        </>
      )}
    </main>
  )
}

/** The scores that are not in the average, and the way to complete them. */
function Pending({ pending }: { pending: number }) {
  const { slug, role } = useManagedForm()
  return (
    <div className="notice notice--changed">
      <p>{text.pending(pending)}</p>
      {seesSubmissions(role) && (
        <Link className="link-button" to={`/manage/${slug}/correct`}>
          {text.correctThem(pending)}
        </Link>
      )}
    </div>
  )
}

/** Since when they have arrived, and how long they take. */
function Facts() {
  const { first, last, usualSeconds } = useLoaderData<OpenedResults>().results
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
  /** The ones that count for the score, if it is a questionnaire. */
  scored: Set<string>
}

/** The questions of a page of the form, two by two if there is room. */
function PageOfTallies({ page, results, scored }: PageOfTalliesProps) {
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
            isScored={scored.has(question.id)}
            labelledBy={`question-${question.id}`}
          />
        ))}
      </div>
    </section>
  )
}
