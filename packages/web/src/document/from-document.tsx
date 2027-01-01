import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { useCreation, useOpenCollection } from '../manage/creation.ts'
import { messages } from '../messages.ts'
import { readFile } from '../publish/definition-file.ts'
import { DocumentField } from './document-field.tsx'
import { readDocument } from './read-document.ts'
import type { ToReview } from './review-page.tsx'

const text = messages.fromDocument

/** To begin a form with a document: it is read in the browser, and then somebody looks at what has been understood. */
export function FromDocument() {
  const navigate = useNavigate()
  const { query } = useOpenCollection()
  const refused = useRef<string>(undefined)
  const { create } = useCreation((problem) => {
    refused.current = problem
  })
  return (
    <DocumentField
      title={text.title}
      limits={text.limits}
      onRead={async (file, options) => {
        const result = await readDocument(file, options)
        if (options.signal.aborted) return
        if ('problem' in result) return text.problems[result.problem]
        if ('definition' in result) {
          await create(() => readFile(result.definition))
          return refused.current === undefined ? undefined : { what: refused.current }
        }
        const state: ToReview = { name: file.name, understood: result.understood }
        await navigate(`/manage/new/document${query}`, { state })
      }}
    />
  )
}
