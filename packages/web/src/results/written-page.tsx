import type { WrittenAnswers } from '@kaduforms/api'
import { useLoaderData, useParams } from 'react-router'
import { useManagedForm } from '../manage/form-layout.tsx'
import { Pager } from '../manage/pager.tsx'
import { messages } from '../messages.ts'
import { useInstitution } from '../pages/parts.tsx'
import { isFiltering, useFilter, writeFilter } from './filter.ts'
import { BackToSummary, Quotes } from './written.tsx'

const text = messages.results
const headingId = 'written'

/** All that people have written in a question. */
export function WrittenPage() {
  const institution = useInstitution()
  const { slug, title } = useManagedForm()
  const { question } = useParams()
  const { filter } = useFilter()
  const { label, answers, total, page, pageSize } = useLoaderData<WrittenAnswers>()
  const pageAt = (other: number) =>
    `/manage/${slug}/results/${encodeURIComponent(question!)}${writeFilter(filter, other)}`
  return (
    <main className="page">
      <title>{`${label} · ${title} · ${institution}`}</title>
      <BackToSummary />
      <div className="toolbar toolbar--views">
        <h2 className="toolbar__title" id={headingId}>
          {label}
        </h2>
        <p className="toolbar__count">{text.count(total)}</p>
      </div>
      {isFiltering(filter) && <p className="page__text">{text.narrow.onlySome}</p>}
      <div className="block">
        <Quotes answers={answers} hasNumbers labelledBy={headingId} />
        <Pager page={page} pageSize={pageSize} total={total} pageAt={pageAt} />
      </div>
    </main>
  )
}
