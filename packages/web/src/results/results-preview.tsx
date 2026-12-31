import type { ChosenResults, ResultsToPublish } from '@kaduforms/api'
import { formOfResults, type QuizPart } from '@kaduforms/core'
import { useEffect, useState } from 'react'
import { useLoaderData, useParams } from 'react-router'
import { SeenResults } from './public-page.tsx'

/** What this page says to the one that has it, when it can hear what has been chosen. */
export const isListening = 'listening'

/** The results as anybody will see them, inside the page where they are chosen. What is chosen there is only seen here. */
export function ResultsPreview() {
  const { slug } = useParams()
  const {
    form,
    questions,
    quiz,
    chosen: _chosen,
    quizParts: _quizParts,
    isPublished: _isPublished,
    arrived: _arrived,
    ...rest
  } = useLoaderData<ResultsToPublish>()
  const [chosen, setChosen] = useState<ChosenResults>()
  useEffect(() => {
    const hear = ({ origin, source, data }: MessageEvent) => {
      if (origin === location.origin && source === parent && data !== isListening)
        setChosen(data as ChosenResults)
    }
    addEventListener('message', hear)
    parent.postMessage(isListening, location.origin)
    return () => removeEventListener('message', hear)
  }, [])
  if (!chosen) return null
  const { message: _before, ...seen } = rest
  const has = (part: QuizPart) => chosen.quizParts?.includes(part) ?? false
  const { scores, hits } = quiz?.told ?? {}
  return (
    <SeenResults
      isTrial
      results={{
        ...seen,
        slug: slug!,
        form: formOfResults(form, chosen.questions, has('right')),
        questions: questions.filter(({ id }) => chosen.questions.includes(id)),
        quiz: { ...(scores && has('scores') && { scores }), ...(hits && has('hits') && { hits }) },
        ...(chosen.message?.trim() && { message: chosen.message }),
      }}
    />
  )
}
